from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from import_export.admin import ImportExportMixin, ExportMixin

from .models import DeviceToken, OTP, SystemSettings, User, UserProfile


@admin.register(User)
class UserAdmin(ImportExportMixin, BaseUserAdmin):
    list_display = ('id', 'phone_number', 'country', 'language_preference', 'citation_preference', 'is_active', 'is_staff', 'created_at')
    list_filter = ('is_active', 'is_staff', 'language_preference', 'country')
    search_fields = ('phone_number', 'referral_code')
    ordering = ('-created_at',)
    readonly_fields = ('referral_code', 'created_at')

    fieldsets = (
        (None, {'fields': ('phone_number', 'password')}),
        ('Profile', {'fields': ('country', 'referral_code', 'referred_by')}),
        ('Preferences', {'fields': ('language_preference', 'citation_preference')}),
        ('Permissions', {'fields': ('is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Dates', {'fields': ('created_at', 'last_login')}),
    )
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('phone_number', 'country', 'password1', 'password2'),
        }),
    )


@admin.register(UserProfile)
class UserProfileAdmin(ImportExportMixin, admin.ModelAdmin):
    list_display = ('user', 'occupation', 'profile_completed', 'embedding_status', 'embedding_updated_at', 'updated_at')
    list_filter = ('profile_completed', 'occupation')
    search_fields = ('user__phone_number',)
    readonly_fields = (
        'profile_text', 'embedding_status', 'embedding_hash',
        'embedding_updated_at', 'created_at', 'updated_at',
    )

    @admin.display(description='Profile text (used for semantic search)')
    def profile_text(self, obj):
        return obj.get_profile_text()

    @admin.display(description='Embedding', boolean=True)
    def embedding_status(self, obj):
        """True when the cached vector is up to date with the current profile text."""
        return obj.embedding_is_current()


@admin.register(OTP)
class OTPAdmin(ExportMixin, admin.ModelAdmin):
    list_display = ('phone_number', 'code', 'created_at', 'expires_at', 'is_used', )
    list_filter = ('is_used',)
    search_fields = ('phone_number',)
    readonly_fields = ('code', 'created_at', 'expires_at')


@admin.register(DeviceToken)
class DeviceTokenAdmin(ExportMixin, admin.ModelAdmin):
    list_display = ('id', 'user', 'platform', 'country', 'is_active', 'updated_at')
    list_filter = ('platform', 'country', 'is_active')
    search_fields = ('user__phone_number', 'token')
    readonly_fields = ('created_at', 'updated_at')


@admin.register(SystemSettings)
class SystemSettingsAdmin(admin.ModelAdmin):
    def has_add_permission(self, request):
        return not SystemSettings.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False
