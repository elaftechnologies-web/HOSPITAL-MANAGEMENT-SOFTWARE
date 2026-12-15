from django.apps import AppConfig

class InpatientConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.inpatient'

    def ready(self):
        import apps.inpatient.signals  # noqa
