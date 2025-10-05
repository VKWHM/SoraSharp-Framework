# SoraSharp Core Module

The SoraSharp module is the foundational core of the SoraSharp Framework, providing essential authentication, user management, and security infrastructure for the entire system.

## Overview

SoraSharp serves as the backbone authentication and authorization system, offering a custom user model with enhanced security features, role-based access control, and comprehensive user management capabilities specifically designed for drone control and mission management systems.

## Architecture

### Core Components

- **Custom User Model**: Enhanced Django user model with nickname support and password reset functionality
- **Authentication System**: Secure login/logout with CSRF protection and role-based access
- **Authorization Middleware**: Force authentication and password reset enforcement
- **API Serializers**: RESTful user data serialization with security controls
- **Permission Decorators**: Flexible access control for views and endpoints

## Features

### 🔐 Enhanced User Authentication

- **Custom User Model** (`User`): Extended Django user with additional fields
- **Username & Nickname**: Separate display names with validation
- **Password Reset Flow**: Forced password reset for security compliance
- **ASCII Nickname Validation**: Strict character validation for nicknames

### 🛡️ Security & Authorization

- **Role-Based Access Control**: Superuser vs standard user permissions
- **Force Authentication Middleware**: Automatic authentication enforcement
- **Password Reset Middleware**: Mandatory password reset handling
- **CSRF Protection**: Built-in CSRF token management
- **Public Endpoint Control**: Granular public access configuration

### 🔌 API Integration

- **RESTful Authentication**: DRF-based authentication endpoints
- **User Management API**: Complete CRUD operations for user accounts
- **Self-Service API**: User profile management endpoints
- **JSON Response Format**: Consistent API response structure

## API Endpoints

### Authentication

| Endpoint | Method | Description | Access |
|----------|--------|-------------|---------|
| `/signin/` | POST | User authentication | Public |
| `/signout/` | GET | User logout | Public |
| `/csrf/` | GET | CSRF token retrieval | Public |

### User Management (Superuser Only)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/users/` | GET | List all users |
| `/users/` | POST | Create new user |
| `/users/{id}/` | GET | Get user details |
| `/users/{id}/` | PUT | Update user |
| `/users/{id}/` | DELETE | Delete user |

### Self-Service

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/self/` | GET | Get own profile |
| `/self/` | PUT | Update own profile |

## Security Features

### Middleware Components

#### ForceAuthenticationMiddleware

```python
# Enforces authentication for all endpoints except public ones
PUBLICLY_ACCESSIBLE_FUNCTIONS = []  # Populated by @publicly_accessible decorator
```

#### PasswordResetMiddleware

```python
# Forces password reset when user.reset_password is True
# Blocks access to all endpoints except logout, self-user, csrf, and login
```

### Access Control Decorators

#### @publicly_accessible

```python
@publicly_accessible
def get_csrf_token(request):
    return JsonResponse({"csrftoken": get_token(request)})
```

#### @superuser_required

```python
@superuser_required
def admin_function(request):
    # Only superusers can access
```

#### SuperuserRequiredMixin

```python
class AdminView(SuperuserRequiredMixin, APIView):
    # Class-based view superuser protection
```

## Integration with Other Modules

### PluginManager Integration

- Provides user context for plugin permissions
- Authenticates plugin API access
- Manages plugin installation permissions

### VehicleManager Integration

- Authenticates vehicle control access
- Provides user context for mission logging
- Controls vehicle operation permissions

### Frontend Integration

- Provides authentication state to React frontend
- Manages user sessions and CSRF tokens
- Handles login/logout flow

## Testing

The module includes comprehensive tests covering:

- User model validation and methods
- Authentication flow and security
- API endpoint functionality
- Middleware behavior
- Serializer validation

### Running Tests

```bash
python manage.py test SoraSharp.tests
```

---

The SoraSharp core module provides the secure foundation upon which all other framework components build, ensuring robust authentication and authorization throughout the drone control and mission management system.

