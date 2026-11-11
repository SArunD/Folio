using System.ComponentModel.DataAnnotations;

namespace Folio.Server.DTOs;

public sealed record CreateUserRequest(
    [Required, StringLength(50, MinimumLength = 3)] string Username,
    [Required, EmailAddress] string Email,
    [Required, StringLength(100, MinimumLength = 8)] string Password);

public sealed record UpdateUserRequest(
    [StringLength(50, MinimumLength = 3)] string? Username = null,
    [EmailAddress] string? Email = null,
    [StringLength(100, MinimumLength = 8)] string? Password = null);

public sealed record UserResponse(
    Guid Id,
    string Username,
    string Email,
    Role Role,
    DateTime CreatedAt);

public sealed record SetRoleRequest(
    Role Role);
