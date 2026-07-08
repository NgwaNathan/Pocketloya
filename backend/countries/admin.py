from django.contrib import admin
from import_export.admin import ImportExportModelAdmin

from .models import SupportedCountry


@admin.register(SupportedCountry)
class SupportedCountryAdmin(ImportExportModelAdmin):
    list_display = ('flag_emoji', 'long_name', 'short_name', 'country_code', 'iso_code', 'timezone', 'is_active')
    list_filter = ('is_active',)
    search_fields = ('long_name', 'short_name', 'country_code', 'iso_code')
    list_editable = ('is_active',)
