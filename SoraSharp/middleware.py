from django.shortcuts import redirect, reverse


class PasswordResetMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request, *args, **kwargs):
        if request.user.is_authenticated and request.user.password_reset:
            if request.path not in [reverse('main:logout_page'), reverse("main:password_reset_page")]:
                return redirect(reverse("main:password_reset_page"))
        return self.get_response(request)
