from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import path, include
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView, SpectacularRedocView



urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('ai_app.urls')),
    path('api/auth/', include('users.urls')),
    path('api/cases/', include('cases.urls')),
    path('api/voices/', include('voices.urls')),
    

    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),
    path('api/documents/', include('documents.urls')),
    path('api/billing/', include('billing.urls')),
    path('api/countries/', include('countries.urls')),
    path('api/payments/', include('payments.urls')),
    path('api/payments/webhook/', include('kunshort_payment.urls')),
    path('api/starters/', include('starters.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

