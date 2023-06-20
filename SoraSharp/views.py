from django.contrib.auth.decorators import login_required, user_passes_test
from django.http import HttpResponse
from django.shortcuts import redirect, render, reverse
from django.utils.decorators import method_decorator
from django.views import View

from .forms import CustomUserCreationForm
from .models import User
from .utils import SuperuserRequiredMixin, superuser_required


@login_required
def dashboard(request):
    users = User.objects.all()
    context = {
        "users": users,
    }
    return render(request, 'dashboard.html', context)

class UserRegister(SuperuserRequiredMixin, View):
    def get(self, request):
        form = CustomUserCreationForm()
        return render(request, "user/register.html", {
            'form': form,
        })

    def post(self, request):
        form = CustomUserCreationForm(request.POST)
        if form.is_valid():
            form.save()
            return redirect(reverse("main:dashboard_page"))
        return render(request, "user/register.html", {'form': form})
