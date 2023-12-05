from django.contrib.auth import password_validation as validators
from django.core.exceptions import ValidationError
from rest_framework import serializers

from SoraSharp.models import User


class UserSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
        'id', 'username', 'nick_name', 'password', 'reset_password', 'name', 'is_superuser', 'is_active', 'last_login')
        extra_kwargs = {
            'password': {'write_only': True},
            'nick_name': {'write_only': True}
        }
        read_only_fields = ('id', 'is_superuser', 'name', 'last_login')

    @staticmethod
    def get_name(obj):
        return obj.get_name()

    def create(self, validated_data):
        user = User.objects.create_user(**validated_data)
        return user

    def update(self, instance, validated_data):
        instance.username = validated_data.get('username', instance.username)
        instance.nick_name = validated_data.get('nick_name', instance.nick_name)
        instance.is_active = validated_data.get('is_active', instance.is_active)
        instance.reset_password = validated_data.get('reset_password', instance.reset_password)

        password = validated_data.get('password')
        if password:
            instance.set_password(password)

        instance.save()
        return instance


class SelfUserSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ('id', 'name', 'nick_name', 'last_login', 'is_superuser', 'password', 'reset_password')
        extra_kwargs = {
            'password': {'write_only': True},
            'nick_name': {'write_only': True}
        }
        read_only_fields = ('id', 'last_login', 'name', 'is_superuser',)

    @staticmethod
    def get_name(obj):
        return obj.get_name()

    def update(self, instance, validated_data):
        instance.nick_name = validated_data.get('nick_name', instance.nick_name)
        instance.reset_password = validated_data.get('reset_password', instance.reset_password)

        password = validated_data.get('password')
        if password:
            instance.set_password(password)

        instance.save()
        return instance

    @staticmethod
    def validate_password(value):
        try:
            validators.validate_password(value)
        except ValidationError as exc:
            raise serializers.ValidationError(list(exc.messages))
        return value
