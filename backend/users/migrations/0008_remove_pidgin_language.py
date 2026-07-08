from django.db import migrations, models


def pcm_to_en(apps, schema_editor):
    User = apps.get_model('users', 'User')
    User.objects.filter(language_preference='pcm').update(language_preference='en')


def noop(apps, schema_editor):
    # No reverse data migration — 'pcm' is no longer a supported language.
    pass


class Migration(migrations.Migration):

    dependencies = [
        ('users', '0007_user_notifications_enabled_user_voice_autoplay'),
    ]

    operations = [
        migrations.RunPython(pcm_to_en, noop),
        migrations.AlterField(
            model_name='user',
            name='language_preference',
            field=models.CharField(
                choices=[('en', 'English'), ('fr', 'French')],
                default='en',
                max_length=5,
            ),
        ),
    ]
