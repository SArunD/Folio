using System.ComponentModel.DataAnnotations;

namespace Folio.Server.DTOs;

public sealed record CreateUserRequest(
    [property: Required, StringLength(50, MinimumLength = 3)] string Username,
    [property: Required, EmailAddress] string Email,
    [property: Required, StringLength(100, MinimumLength = 8)] string Password);

public sealed record UpdateUserRequest(
    [property: StringLength(50, MinimumLength = 3)] string? Username = null,
    [property: EmailAddress] string? Email = null,
    [property: StringLength(100, MinimumLength = 8)] string? Password = null);

public sealed record UserResponse(
    Guid Id,
    string Username,
    string Email,
    Role Role,
    DateTime CreatedAt);

public sealed record SetRoleRequest(
    Role Role);
