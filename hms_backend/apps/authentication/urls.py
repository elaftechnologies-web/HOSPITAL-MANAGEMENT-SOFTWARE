"""
Authentication URL Configuration
"""
from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    DemoConfigView, LoginView, LogoutView, MeView, ChangePasswordView,
    UserCreateView, UserListView,
    RoleListView, RoleDetailView, RolePermissionUpdateView,
    ModuleListView,
    CustomRoleListCreateView, CustomRoleDetailView,
    UserPermissionsView,
    SuperAdminUserManagementAPIView, SuperAdminUserDetailAPIView,
    SuperAdminToggleUserActiveAPIView, SuperAdminResetUserPasswordAPIView,
    UserAuditLogListView
)

urlpatterns = [
    # Auth
    path('demo-config/', DemoConfigView.as_view(), name='auth-demo-config'),
    path('login/', LoginView.as_view(), name='auth-login'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
    path('logout/', LogoutView.as_view(), name='auth-logout'),
    path('me/', MeView.as_view(), name='auth-me'),
    path('me/permissions/', UserPermissionsView.as_view(), name='auth-me-permissions'),
    path('password/change/', ChangePasswordView.as_view(), name='auth-change-password'),

    # Users & Super Admin Management
    path('users/', UserListView.as_view(), name='user-list'),
    path('users/create/', UserCreateView.as_view(), name='user-create'),
    path('manage-users/', SuperAdminUserManagementAPIView.as_view(), name='manage-users'),
    path('manage-users/<uuid:pk>/', SuperAdminUserDetailAPIView.as_view(), name='manage-user-detail'),
    path('manage-users/<uuid:pk>/toggle-active/', SuperAdminToggleUserActiveAPIView.as_view(), name='manage-user-toggle-active'),
    path('manage-users/<uuid:pk>/reset-password/', SuperAdminResetUserPasswordAPIView.as_view(), name='manage-user-reset-password'),
    path('user-audit-logs/', UserAuditLogListView.as_view(), name='user-audit-logs'),

    # Built-in Roles & Permission Matrix
    path('roles/', RoleListView.as_view(), name='role-list'),
    path('roles/<int:pk>/', RoleDetailView.as_view(), name='role-detail'),
    path('roles/<str:pk>/permissions/', RolePermissionUpdateView.as_view(), name='role-permissions'),

    # Custom Roles (admin-created dynamic roles)
    path('roles/custom/', CustomRoleListCreateView.as_view(), name='custom-role-list-create'),
    path('roles/custom/<int:pk>/', CustomRoleDetailView.as_view(), name='custom-role-detail'),

    # Module Definitions
    path('modules/', ModuleListView.as_view(), name='module-list'),
]
