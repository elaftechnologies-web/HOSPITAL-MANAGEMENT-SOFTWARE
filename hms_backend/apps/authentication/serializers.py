"""
Authentication Serializers
"""
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import User, Role, UserRole, RolePermission, CustomRole, CustomRolePermission, MODULE_CHOICES, MODULE_KEYS


class RolePermissionSerializer(serializers.ModelSerializer):
    module_display = serializers.CharField(source='get_module_display', read_only=True)

    class Meta:
        model = RolePermission
        fields = ['module', 'module_display', 'can_view', 'can_create', 'can_edit', 'can_delete']


class RoleSerializer(serializers.ModelSerializer):
    permissions = RolePermissionSerializer(many=True, read_only=True)
    is_protected = serializers.BooleanField(read_only=True)
    display_name = serializers.CharField(source='get_name_display', read_only=True)

    class Meta:
        model = Role
        fields = ['id', 'name', 'display_name', 'description', 'is_protected', 'permissions', 'created_at']


class RolePermissionUpdateSerializer(serializers.Serializer):
    """Used for PATCH /roles/{id}/permissions/ — accepts list of module permissions."""
    permissions = serializers.ListField(
        child=serializers.DictField(),
        write_only=True
    )

    def validate_permissions(self, value):
        valid_modules = set(MODULE_KEYS)
        for item in value:
            if 'module' not in item:
                raise serializers.ValidationError("Each permission entry must have a 'module' key.")
            if item['module'] not in valid_modules:
                raise serializers.ValidationError(f"Invalid module: {item['module']}")
        return value

    def save(self, role):
        permissions_data = self.validated_data['permissions']
        for perm_data in permissions_data:
            module = perm_data.get('module')
            RolePermission.objects.update_or_create(
                role=role,
                module=module,
                defaults={
                    'can_view':   bool(perm_data.get('can_view', False)),
                    'can_create': bool(perm_data.get('can_create', False)),
                    'can_edit':   bool(perm_data.get('can_edit', False)),
                    'can_delete': bool(perm_data.get('can_delete', False)),
                }
            )
        return role


class CustomRolePermissionSerializer(serializers.ModelSerializer):
    module_display = serializers.CharField(source='get_module_display', read_only=True)

    class Meta:
        model = CustomRolePermission
        fields = ['module', 'module_display', 'can_view', 'can_create', 'can_edit', 'can_delete']


class CustomRoleSerializer(serializers.ModelSerializer):
    permissions = CustomRolePermissionSerializer(many=True, read_only=True)
    created_by_name = serializers.CharField(source='created_by.full_name', read_only=True, default=None)
    base_role_display = serializers.CharField(source='get_base_role_display', read_only=True)
    permissions_data = serializers.ListField(
        child=serializers.DictField(),
        write_only=True,
        required=False,
        help_text="List of {module, can_view, can_create, can_edit, can_delete}"
    )

    class Meta:
        model = CustomRole
        fields = [
            'id', 'name', 'description', 'base_role', 'base_role_display',
            'is_active', 'created_by_name', 'created_at', 'updated_at',
            'permissions', 'permissions_data',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'created_by_name']

    def validate_name(self, value):
        # Check against built-in role names to avoid collision
        builtin = [r[0] for r in Role.ROLE_CHOICES]
        if value.upper().replace(' ', '_') in builtin:
            raise serializers.ValidationError("Cannot use a built-in role name.")
        return value

    def create(self, validated_data):
        permissions_data = validated_data.pop('permissions_data', [])
        request = self.context.get('request')
        validated_data['created_by'] = request.user if request else None
        custom_role = CustomRole.objects.create(**validated_data)
        self._save_permissions(custom_role, permissions_data)
        return custom_role

    def update(self, instance, validated_data):
        permissions_data = validated_data.pop('permissions_data', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if permissions_data is not None:
            self._save_permissions(instance, permissions_data)
        return instance

    def _save_permissions(self, custom_role, permissions_data):
        valid_modules = set(MODULE_KEYS)
        for perm_data in permissions_data:
            module = perm_data.get('module')
            if module in valid_modules:
                CustomRolePermission.objects.update_or_create(
                    custom_role=custom_role,
                    module=module,
                    defaults={
                        'can_view':   bool(perm_data.get('can_view', False)),
                        'can_create': bool(perm_data.get('can_create', False)),
                        'can_edit':   bool(perm_data.get('can_edit', False)),
                        'can_delete': bool(perm_data.get('can_delete', False)),
                    }
                )
        # Ensure all modules exist (fill with False defaults)
        for module_key in valid_modules:
            CustomRolePermission.objects.get_or_create(
                custom_role=custom_role,
                module=module_key,
                defaults={'can_view': False, 'can_create': False, 'can_edit': False, 'can_delete': False}
            )


class RoleSerializer(serializers.ModelSerializer):
    permissions = RolePermissionSerializer(many=True, read_only=True)
    is_protected = serializers.BooleanField(read_only=True)
    display_name = serializers.CharField(source='get_name_display', read_only=True)

    class Meta:
        model = Role
        fields = ['id', 'name', 'display_name', 'description', 'is_protected', 'permissions', 'created_at']


class UserRoleSerializer(serializers.ModelSerializer):
    role = RoleSerializer(read_only=True)

    class Meta:
        model = UserRole
        fields = ['role', 'is_primary', 'assigned_at']


class UserSerializer(serializers.ModelSerializer):
    roles = UserRoleSerializer(source='userrole_set', many=True, read_only=True)
    full_name = serializers.ReadOnlyField()
    avatar_url = serializers.SerializerMethodField()
    custom_role_name = serializers.CharField(source='custom_role.name', read_only=True, default=None)
    permissions = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id', 'email', 'first_name', 'last_name', 'full_name',
            'phone', 'avatar_url', 'roles', 'custom_role_name',
            'is_active', 'created_at', 'permissions',
        ]
        read_only_fields = ['id', 'created_at']

    def get_avatar_url(self, obj):
        if obj.avatar:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.avatar.url)
        return None

    def get_permissions(self, obj):
        return obj.get_permissions_map()


class UserCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True)
    role = serializers.ChoiceField(choices=Role.ROLE_CHOICES, write_only=True)
    custom_role_id = serializers.PrimaryKeyRelatedField(
        queryset=CustomRole.objects.all(),
        required=False,
        allow_null=True,
        write_only=True
    )

    class Meta:
        model = User
        fields = ['email', 'first_name', 'last_name', 'phone', 'password', 'confirm_password', 'role', 'custom_role_id']

    def validate(self, data):
        if data['password'] != data.pop('confirm_password'):
            raise serializers.ValidationError({"confirm_password": "Passwords do not match"})
        return data

    def create(self, validated_data):
        role_name = validated_data.pop('role')
        custom_role = validated_data.pop('custom_role_id', None)
        user = User.objects.create_user(**validated_data)
        role, _ = Role.objects.get_or_create(name=role_name)
        UserRole.objects.create(user=user, role=role, is_primary=True)
        if custom_role:
            user.custom_role = custom_role
            user.save(update_fields=['custom_role'])
        return user


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, min_length=8)
    confirm_new_password = serializers.CharField(write_only=True)

    def validate(self, data):
        if data['new_password'] != data['confirm_new_password']:
            raise serializers.ValidationError({"confirm_new_password": "Passwords do not match"})
        return data

    def validate_old_password(self, value):
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError("Old password is incorrect")
        return value


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Custom token serializer that adds user role + permission map to token."""

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['email'] = user.email
        token['full_name'] = user.full_name
        primary_role = user.get_primary_role()
        token['role'] = primary_role.name if primary_role else ('SUPER_ADMIN' if user.is_superuser else 'PATIENT')
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        user = self.user
        primary_role = user.get_primary_role()
        role_name = primary_role.name if primary_role else ('SUPER_ADMIN' if user.is_superuser else 'PATIENT')
        # Embed full permissions map in login response so frontend has it immediately
        permissions = user.get_permissions_map()
        custom_role = user.custom_role
        data['user'] = {
            'id': str(user.id),
            'email': user.email,
            'full_name': user.full_name,
            'role': role_name,
            'custom_role': custom_role.name if custom_role else None,
            'custom_role_base': custom_role.base_role if custom_role else None,
            'must_change_password': user.must_change_password,
            'permissions': permissions,
        }
        return data


class UserManagementAuditLogSerializer(serializers.ModelSerializer):
    performed_by_name = serializers.CharField(source='performed_by.full_name', read_only=True, default='System')
    action_display = serializers.CharField(source='get_action_display', read_only=True)

    class Meta:
        from .models import UserManagementAuditLog
        model = UserManagementAuditLog
        fields = ['id', 'performed_by_name', 'target_email', 'action', 'action_display', 'details', 'created_at']

