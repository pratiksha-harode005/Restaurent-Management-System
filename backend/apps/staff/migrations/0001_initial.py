from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = []

    operations = [
        migrations.CreateModel(
            name='StaffBootstrapSource',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('source', models.CharField(max_length=50, unique=True)),
                ('completed_at', models.DateTimeField(blank=True, null=True)),
            ],
            options={'db_table': 'django_staff_bootstrap_sources'},
        ),
        migrations.CreateModel(
            name='StaffMember',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('name', models.CharField(max_length=150)),
                ('employee_id', models.CharField(blank=True, db_index=True, default='', max_length=40)),
                ('email', models.EmailField(max_length=254, unique=True)),
                ('role', models.CharField(db_index=True, default='kitchen', max_length=80)),
                ('department', models.CharField(blank=True, default='Kitchen', max_length=100)),
                ('phone', models.CharField(blank=True, default='', max_length=40)),
                ('shift', models.CharField(blank=True, default='General', max_length=100)),
                ('shift_time', models.CharField(blank=True, default='', max_length=100)),
                ('status', models.CharField(db_index=True, default='Active', max_length=32)),
                ('attendance_status', models.CharField(db_index=True, default='On Duty', max_length=32)),
                ('salary', models.CharField(blank=True, default='', max_length=40)),
                ('joined', models.CharField(blank=True, default='', max_length=40)),
                ('station', models.CharField(blank=True, default='', max_length=120)),
                ('designation', models.CharField(blank=True, default='', max_length=120)),
                ('experience_tenure', models.CharField(blank=True, default='', max_length=100)),
                ('specialty', models.CharField(blank=True, default='', max_length=200)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True, db_index=True)),
            ],
            options={'db_table': 'django_staff_members', 'ordering': ['name', 'id']},
        ),
    ]
