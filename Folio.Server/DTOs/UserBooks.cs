using System.ComponentModel.DataAnnotations;

namespace Folio.Server.DTOs;

public sealed record CreateUserBookRequest(
    Guid BookId,
    Status Status,
    [Range(0, int.MaxValue)] int CurrentPage = 0,
    [Range(1, 5)] int? Rating = null,
    string? Review = null,
    string? Notes = null,
    DateTime? StartedAt = null,
    DateTime? FinishedAt = null);

public sealed record UpdateUserBookRequest(
    Status? Status = null,
    [Range(0, int.MaxValue)] int? CurrentPage = null,
    [Range(1, 5)] int? Rating = null,
    string? Review = null,
    string? Notes = null,
    DateTime? StartedAt = null,
    DateTime? FinishedAt = null);

public sealed record ImportUserBookRequest(
    string? GoogleVolumeId = null,
    string? Isbn = null,
    string? Title = null,
    string? Author = null,
    Status Status = Status.WantToRead,
    [Range(0, int.MaxValue)] int CurrentPage = 0,
    [Range(1, 5)] int? Rating = null,
    string? Review = null,
    string? Notes = null,
    DateTime? StartedAt = null,
    DateTime? FinishedAt = null);

public sealed record UserBookResponse(
    Guid Id,
    BookResponse Book,
    Status Status,
    int CurrentPage,
    int? Rating,
    string? Review,
    string? Notes,
    DateTime? StartedAt,
    DateTime? FinishedAt);
