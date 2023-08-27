from rest_framework import serializers

from SoraSharp.models import User


class UserSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'nick_name', 'is_active', 'last_login', 'password', 'name']
        extra_kwargs = {
            'password': {'write_only': True},
            'nick_name': {'write_only': True}
        }
        read_only_fields = ('id', 'last_login', 'name')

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

        password = validated_data.get('password')
        if password:
            instance.set_password(password)

        instance.save()
        return instance


class SelfUserSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['name', 'nick_name', 'last_login', 'password']
        extra_kwargs = {
            'password': {'write_only': True},
            'nick_name': {'write_only': True}
        }
        read_only_fields = ('last_login', 'name')

    @staticmethod
    def get_name(obj):
        return obj.get_name()

    def update(self, instance, validated_data):
        instance.nick_name = validated_data.get('nick_name', instance.nick_name)

        password = validated_data.get('password')
        if password:
            instance.set_password(password)

        instance.save()
        return instance
