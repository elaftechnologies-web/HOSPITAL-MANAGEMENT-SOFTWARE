from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ItemViewSet, ItemCategoryViewSet

router = DefaultRouter()
router.register(r'categories', ItemCategoryViewSet, basename='item-category')
router.register(r'items', ItemViewSet, basename='item')

urlpatterns = [
    path('', include(router.urls)),
]
