namespace Folio.Server.DTOs;

public sealed record CreateUserRequest(
    string Username,
    string Email,
    string Password);

public sealed record UpdateUserRequest(
    string? Username = null,
    string? Email = null,
    string? Password = null);

public sealed record UserResponse(
    Guid Id,
    string Username,
    string Email,
    Role Role,
    DateTime CreatedAt);

public sealed record SetRoleRequest(
    Role Role);
