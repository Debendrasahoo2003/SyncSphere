from rest_framework import generics, permissions
from rest_framework_simplejwt.views import TokenObtainPairView, TokenBlacklistView
from .serializers import RegisterSerializer, UserSerializer, CustomTokenObtainPairSerializer
from django.contrib.auth import get_user_model

User = get_user_model()


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


class LoginView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        if response.status_code == 200:
            User.objects.filter(email=request.data.get('email')).update(is_online=True)
        return response


class LogoutView(TokenBlacklistView):
    def post(self, request, *args, **kwargs):
        if request.user.is_authenticated:
            from django.utils import timezone
            request.user.is_online = False
            request.user.last_seen = timezone.now()
            request.user.save(update_fields=['is_online', 'last_seen'])
        return super().post(request, *args, **kwargs)


class ProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user


class UserSearchView(generics.ListAPIView):
    serializer_class = UserSerializer

    def get_queryset(self):
        q = self.request.query_params.get('q', '')
        return User.objects.filter(email__icontains=q) | User.objects.filter(username__icontains=q)
