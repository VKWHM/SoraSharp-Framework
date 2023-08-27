# from django import forms
# from django.contrib.auth.forms import AuthenticationForm, UsernameField
# from django.utils.translation import gettext_lazy as _
#
# from .models import User
#
#
# class CustomAuthenticationForm(AuthenticationForm):
#     def __init__(self, *args, **kwargs):
#         super().__init__(*args, **kwargs)
#         for field_name in ['username', 'password']:
#             self.fields[field_name].widget.attrs.update({
#                 "class":"form__field",
#                 "placeholder":"name",
#                 "autocomplete": "off",
#             })
#
#
# class CustomUserCreationForm(forms.ModelForm):
#     nick_name = forms.CharField(label=_("Nick Name"))
#     password = forms.CharField(
#         label=_("Password"),
#         strip=False,
#         widget=forms.PasswordInput(attrs={"autocomplete": "new-password"}),
#     )
#
#     class Meta:
#         model = User
#         fields = ("username", "nick_name", "password", 'password_reset')
#         field_classes = {"username": UsernameField}
#
#     def __init__(self, *args, **kwargs):
#         super().__init__(*args, **kwargs)
#         self.fields[self._meta.model.USERNAME_FIELD].widget.attrs[
#             "autofocus"
#         ] = True
#         self.fields['password_reset'].widget.attrs['checked'] = 'checked'
#
#     def save(self, commit=True):
#         user = super().save(commit=False)
#         user.set_password(self.cleaned_data["password"])
#         if commit:
#             user.save()
#             if hasattr(self, "save_m2m"):
#                 self.save_m2m()
#         return user
