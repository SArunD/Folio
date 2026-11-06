namespace Folio.Server.DTOs;

public sealed record CreateBookRequest(
    string Title,
    string? Author,
    int PageCount,
    string? Thumbnail = null,
    string? GoogleVolumeId = null);

public sealed record BookResponse(
    Guid Id,
    string Title,
    string? Author,
    int PageCount,
    string? Thumbnail);

// public sealed record UserBookRequest(
//     Guid BookId,
//     Status Status,
//     int CurrentPage = 0,
//     int? Rating = null,
//     string? Review = null,
//     string? Notes = null,
//     DateTime? StartedAt = null,
//     DateTime? FinishedAt = null);

// public sealed record UserBookResponse(
//     Guid Id,
//     BookResponse Book,
//     Status Status,
//     int CurrentPage,
//     int? Rating,
//     string? Review,
//     string? Notes,
//     DateTime? StartedAt,
//     DateTime? FinishedAt);

// Minimal shapes for the Google Books volumes endpoint.
internal sealed record GoogleVolume(
    string Id,
    GoogleVolumeInfo? VolumeInfo);

internal sealed record GoogleVolumeInfo(
    string? Title,
    string[]? Authors,
    int? PageCount,
    GoogleImageLinks? ImageLinks,
    GoogleIndustryIdentifier[]? IndustryIdentifiers);

internal sealed record GoogleImageLinks(
    string? Thumbnail);

internal sealed record GoogleIndustryIdentifier(
    string? Type,
    string? Identifier);
