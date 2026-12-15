"""
Authentication Views
"""
import os
import secrets
import string
from django.db.models import Q
from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.tokens import RefreshToken
from .models import User, Role, UserRole, RolePermission, CustomRole, UserManagementAuditLog, MODULE_CHOICES, MODULE_KEYS
from .serializers import (
    UserSerializer, UserCreateSerializer, ChangePasswordSerializer,
    CustomTokenObtainPairSerializer, RoleSerializer,
    RolePermissionUpdateSerializer, CustomRoleSerializer, UserManagementAuditLogSerializer
)
from .permissions import IsAdminUser, IsSuperAdminOnly


class DemoConfigView(APIView):
    """GET /auth/demo-config/ — Return runtime demo password only when SEED_DEMO_DATA=true."""
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        seed_enabled = os.environ.get('SEED_DEMO_DATA', 'false').lower() == 'true'
        demo_password = os.environ.get('DEMO_PASSWORD', '') if seed_enabled else ''
        return Response({
            'demo_mode': bool(seed_enabled and demo_password),
            'demo_password': demo_password,
        })


class LoginView(TokenObtainPairView):
    """POST /auth/login/ — Obtain JWT token pair with role info + permissions."""
    serializer_class = CustomTokenObtainPairSerializer

    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        if response.status_code == 200:
            from django.contrib.auth import get_user_model
            User = get_user_model()
            email = request.data.get('email')
            try:
                user = User.objects.get(email=email)
                user.last_login_ip = request.META.get('REMOTE_ADDR', '')
                user.save(update_fields=['last_login_ip'])
            except User.DoesNotExist:
                pass
        return response


class LogoutView(APIView):
    """POST /auth/logout/ — Blacklist refresh token."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            refresh_token = request.data.get('refresh_token')
            if not refresh_token:
                return Response(
                    {'error': 'refresh_token is required'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            token = RefreshToken(refresh_token)
            token.blacklist()
            return Response({'message': 'Logged out successfully'}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


class MeView(generics.RetrieveUpdateAPIView):
    """GET/PUT /auth/me/ — Current user profile."""
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user


class UserPermissionsView(APIView):
    """GET /auth/me/permissions/ — Returns current user's permissions map."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response({
            'role': request.user.get_primary_role().name if request.user.get_primary_role() else None,
            'custom_role': request.user.custom_role.name if request.user.custom_role else None,
            'permissions': request.user.get_permissions_map(),
        })


class ChangePasswordView(APIView):
    """POST /auth/password/change/ — Change password."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data['new_password'])
        request.user.must_change_password = False
        request.user.save()
        return Response({'message': 'Password changed successfully'})


class UserCreateView(generics.CreateAPIView):
    """POST /auth/users/ — Register new user (Admin only)."""
    serializer_class = UserCreateSerializer
    permission_classes = [IsAdminUser]


class UserListView(generics.ListAPIView):
    """GET /auth/users/ — List all users (Admin only)."""
    serializer_class = UserSerializer
    permission_classes = [IsAdminUser]
    queryset = User.objects.all().select_related('custom_role').prefetch_related('roles')
    search_fields = ['email', 'first_name', 'last_name']
    ordering_fields = ['created_at', 'email']


# ─── Role & Permission Management Views ──────────────────────────────────────

class RoleListView(generics.ListAPIView):
    """GET /auth/roles/ — List all built-in roles with their permissions."""
    serializer_class = RoleSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = Role.objects.all().prefetch_related('permissions')


class RoleDetailView(generics.RetrieveAPIView):
    """GET /auth/roles/{id}/ — Get a single role with full permission matrix."""
    serializer_class = RoleSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = Role.objects.all().prefetch_related('permissions')


class RolePermissionUpdateView(APIView):
    """
    PATCH /auth/roles/{id}/permissions/ — Update a role's permission matrix.
    Admin only. Protected (Admin) roles cannot be modified.
    """
    permission_classes = [IsAdminUser]

    def patch(self, request, pk):
        try:
            if str(pk).isdigit():
                role = Role.objects.get(pk=pk)
            else:
                role, _ = Role.objects.get_or_create(
                    name=pk.upper(),
                    defaults={'description': f'{pk.replace("_", " ").title()} Role'}
                )
        except Exception:
            return Response({'error': 'Role not found'}, status=status.HTTP_404_NOT_FOUND)

        if role.is_protected:
            return Response(
                {'error': f'The {role.name} role is protected and cannot be modified.'},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = RolePermissionUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(role=role)

        # Return updated role
        role.refresh_from_db()
        return Response(RoleSerializer(role).data)

    def get(self, request, pk):
        """GET /auth/roles/{id}/permissions/ — Get permission matrix for a role."""
        try:
            if str(pk).isdigit():
                role = Role.objects.prefetch_related('permissions').get(pk=pk)
            else:
                role, _ = Role.objects.prefetch_related('permissions').get_or_create(
                    name=pk.upper(),
                    defaults={'description': f'{pk.replace("_", " ").title()} Role'}
                )
        except Exception:
            return Response({'error': 'Role not found'}, status=status.HTTP_404_NOT_FOUND)

        # Ensure all modules are present (fill defaults for new modules)
        existing_modules = set(role.permissions.values_list('module', flat=True))
        for module_key, module_label in MODULE_CHOICES:
            if module_key not in existing_modules:
                RolePermission.objects.get_or_create(
                    role=role, module=module_key,
                    defaults={'can_view': False, 'can_create': False, 'can_edit': False, 'can_delete': False}
                )

        role.refresh_from_db()
        return Response(RoleSerializer(role).data)


class ModuleListView(APIView):
    """GET /auth/modules/ — List all available modules and their display names."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response([
            {'key': key, 'label': label}
            for key, label in MODULE_CHOICES
        ])


# ─── Custom Role CRUD ──────────────────────────────────────────────────────────

class CustomRoleListCreateView(generics.ListCreateAPIView):
    """
    GET /auth/roles/custom/ — List all custom roles.
    POST /auth/roles/custom/ — Create a new custom role. Admin only.
    """
    serializer_class = CustomRoleSerializer
    permission_classes = [IsAdminUser]
    queryset = CustomRole.objects.all().prefetch_related('permissions')

    def perform_create(self, serializer):
        serializer.save()


class CustomRoleDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET/PUT/PATCH/DELETE /auth/roles/custom/{id}/ — Manage a specific custom role.
    Admin only.
    """
    serializer_class = CustomRoleSerializer
    permission_classes = [IsAdminUser]
    queryset = CustomRole.objects.all().prefetch_related('permissions')

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        # Check if any users are assigned to this role before deleting
        if instance.users.exists():
            user_count = instance.users.count()
            return Response(
                {'error': f'Cannot delete: {user_count} user(s) are assigned to this role. Reassign them first.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        self.perform_destroy(instance)
        return Response({'message': f'Custom role "{instance.name}" deleted.'}, status=status.HTTP_200_OK)


# ─── Super Admin User Management System ──────────────────────────────────────

def generate_temp_password():
    """Generates a random secure temporary password."""
    chars = string.ascii_letters + string.digits
    rand_str = ''.join(secrets.choice(chars) for _ in range(6))
    return f"HMS@{rand_str}!"


class SuperAdminUserManagementAPIView(APIView):
    """
    Super Admin Only User Management API.
    GET  /auth/manage-users/ → List all users with search, role, department, status filters
    POST /auth/manage-users/ → Create a new staff user account
    """
    permission_classes = [IsSuperAdminOnly]

    def get(self, request):
        qs = User.objects.select_related('custom_role').prefetch_related('roles', 'staff_profile__department').order_by('-created_at')

        search = request.query_params.get('search', '').strip()
        if search:
            qs = qs.filter(
                Q(email__icontains=search) |
                Q(first_name__icontains=search) |
                Q(last_name__icontains=search) |
                Q(phone__icontains=search)
            )

        role_filter = request.query_params.get('role', '').strip()
        if role_filter:
            qs = qs.filter(Q(roles__name=role_filter) | Q(custom_role__name=role_filter)).distinct()

        dept_filter = request.query_params.get('department', '').strip()
        if dept_filter:
            qs = qs.filter(staff_profile__department_id=dept_filter)

        status_filter = request.query_params.get('status', '').strip()
        if status_filter == 'active':
            qs = qs.filter(is_active=True)
        elif status_filter == 'inactive':
            qs = qs.filter(is_active=False)

        user_list = []
        for user in qs:
            primary_role = user.get_primary_role()
            role_name = primary_role.name if primary_role else ('SUPER_ADMIN' if user.is_superuser else 'NURSE')
            dept_name = None
            dept_id = None
            if hasattr(user, 'staff_profile') and user.staff_profile and user.staff_profile.department:
                dept_name = user.staff_profile.department.name
                dept_id = user.staff_profile.department.id

            user_list.append({
                'id': str(user.id),
                'email': user.email,
                'first_name': user.first_name,
                'last_name': user.last_name,
                'full_name': user.full_name,
                'phone': user.phone,
                'role': role_name,
                'custom_role': user.custom_role.name if user.custom_role else None,
                'department_id': dept_id,
                'department_name': dept_name,
                'is_active': user.is_active,
                'must_change_password': user.must_change_password,
                'created_at': user.created_at,
                'last_login': user.last_login,
            })

        return Response({'results': user_list, 'count': len(user_list)})

    def post(self, request):
        email = request.data.get('email', '').strip()
        first_name = request.data.get('first_name', '').strip()
        last_name = request.data.get('last_name', '').strip()
        phone = request.data.get('phone', '').strip()
        role_name = request.data.get('role', 'NURSE').strip()
        custom_role_id = request.data.get('custom_role_id')
        dept_id = request.data.get('department_id')
        password = request.data.get('password', '').strip()

        if not email or not first_name or not last_name:
            return Response({'error': 'Email, First Name, and Last Name are required.'}, status=status.HTTP_400_BAD_REQUEST)

        if User.objects.filter(email__iexact=email).exists():
            return Response({'error': f'User with email "{email}" already exists.'}, status=status.HTTP_400_BAD_REQUEST)

        temp_password = password if password else generate_temp_password()

        user = User.objects.create_user(
            email=email,
            password=temp_password,
            first_name=first_name,
            last_name=last_name,
            phone=phone,
            must_change_password=True,
            is_active=True
        )

        # Assign Role
        role, _ = Role.objects.get_or_create(name=role_name)
        UserRole.objects.create(user=user, role=role, is_primary=True, assigned_by=request.user)

        if custom_role_id:
            try:
                c_role = CustomRole.objects.get(id=custom_role_id)
                user.custom_role = c_role
                user.save(update_fields=['custom_role'])
            except CustomRole.DoesNotExist:
                pass

        # Create/Link Staff Profile
        from apps.staff.models import Staff, Department
        dept = None
        if dept_id:
            dept = Department.objects.filter(id=dept_id).first()

        emp_id = f"EMP-{user.id.hex[:6].upper()}"
        Staff.objects.get_or_create(
            user=user,
            defaults={
                'employee_id': emp_id,
                'department': dept,
                'designation': role_name.title(),
                'specialization': request.data.get('specialization', ''),
                'license_number': request.data.get('license_number', '')
            }
        )

        # Audit log
        UserManagementAuditLog.objects.create(
            performed_by=request.user,
            target_user=user,
            target_email=user.email,
            action='USER_CREATED',
            details=f"Created account for {user.full_name} ({user.email}) with role '{role_name}'."
        )

        return Response({
            'message': 'User account created successfully.',
            'temp_password': temp_password,
            'user': {
                'id': str(user.id),
                'email': user.email,
                'full_name': user.full_name,
                'role': role_name,
                'must_change_password': True
            }
        }, status=status.HTTP_201_CREATED)


class SuperAdminUserDetailAPIView(APIView):
    """
    PUT /auth/manage-users/{id}/ → Edit user
    DELETE /auth/manage-users/{id}/ → Delete user
    """
    permission_classes = [IsSuperAdminOnly]

    def put(self, request, pk):
        try:
            user = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)

        first_name = request.data.get('first_name', user.first_name).strip()
        last_name = request.data.get('last_name', user.last_name).strip()
        phone = request.data.get('phone', user.phone).strip()
        role_name = request.data.get('role')
        custom_role_id = request.data.get('custom_role_id')
        dept_id = request.data.get('department_id')

        user.first_name = first_name
        user.last_name = last_name
        user.phone = phone
        user.save()

        if role_name:
            role, _ = Role.objects.get_or_create(name=role_name)
            UserRole.objects.filter(user=user).delete()
            UserRole.objects.create(user=user, role=role, is_primary=True, assigned_by=request.user)

        if custom_role_id is not None:
            if custom_role_id:
                c_role = CustomRole.objects.filter(id=custom_role_id).first()
                user.custom_role = c_role
            else:
                user.custom_role = None
            user.save(update_fields=['custom_role'])

        # Update staff department
        from apps.staff.models import Staff, Department
        staff, _ = Staff.objects.get_or_create(user=user, defaults={'employee_id': f"EMP-{user.id.hex[:6].upper()}"})
        if dept_id:
            dept = Department.objects.filter(id=dept_id).first()
            staff.department = dept
            staff.save(update_fields=['department'])

        UserManagementAuditLog.objects.create(
            performed_by=request.user,
            target_user=user,
            target_email=user.email,
            action='USER_EDITED',
            details=f"Updated profile details and role for {user.full_name}."
        )

        return Response({'message': f'User {user.full_name} updated successfully.'})

    def delete(self, request, pk):
        try:
            user = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)

        if user.id == request.user.id:
            return Response({'error': 'You cannot delete your own Super Admin account.'}, status=status.HTTP_400_BAD_REQUEST)

        email = user.email
        UserManagementAuditLog.objects.create(
            performed_by=request.user,
            target_user=None,
            target_email=email,
            action='USER_DELETED',
            details=f"Permanently deleted user account for {email}."
        )

        user.delete()
        return Response({'message': f'User {email} deleted successfully.'})


class SuperAdminToggleUserActiveAPIView(APIView):
    """POST /auth/manage-users/{id}/toggle-active/ → Activate / Deactivate account."""
    permission_classes = [IsSuperAdminOnly]

    def post(self, request, pk):
        try:
            user = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)

        if user.id == request.user.id:
            return Response({'error': 'You cannot deactivate your own Super Admin account.'}, status=status.HTTP_400_BAD_REQUEST)

        user.is_active = not user.is_active
        user.save(update_fields=['is_active'])

        action = 'USER_ACTIVATED' if user.is_active else 'USER_DEACTIVATED'
        UserManagementAuditLog.objects.create(
            performed_by=request.user,
            target_user=user,
            target_email=user.email,
            action=action,
            details=f"Changed user status to {'ACTIVE' if user.is_active else 'INACTIVE'}."
        )

        return Response({
            'message': f"User account {'activated' if user.is_active else 'deactivated'} successfully.",
            'is_active': user.is_active
        })


class SuperAdminResetUserPasswordAPIView(APIView):
    """POST /auth/manage-users/{id}/reset-password/ → Generate new temp password."""
    permission_classes = [IsSuperAdminOnly]

    def post(self, request, pk):
        try:
            user = User.objects.get(pk=pk)
        except User.DoesNotExist:
            return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)

        temp_password = generate_temp_password()
        user.set_password(temp_password)
        user.must_change_password = True
        user.save()

        UserManagementAuditLog.objects.create(
            performed_by=request.user,
            target_user=user,
            target_email=user.email,
            action='USER_PASSWORD_RESET',
            details=f"Reset password for {user.full_name} ({user.email}). Temporary password generated."
        )

        return Response({
            'message': f"Password reset for {user.full_name}.",
            'temp_password': temp_password
        })


class UserAuditLogListView(generics.ListAPIView):
    """GET /auth/user-audit-logs/ → List all user management audit logs."""
    permission_classes = [IsSuperAdminOnly]
    serializer_class = UserManagementAuditLogSerializer
    queryset = UserManagementAuditLog.objects.select_related('performed_by').all()

