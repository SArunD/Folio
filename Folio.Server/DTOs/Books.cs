using System.ComponentModel.DataAnnotations;

namespace Folio.Server.DTOs;

public sealed record CreateBookRequest(
    [property: Required, StringLength(255)] string Title,
    [property: StringLength(255)] string? Author,
    [property: Range(0, int.MaxValue)] int PageCount,
    string[]? Topics = null,
    int? PublishedYear = null,
    string? Description = null,
    string? Thumbnail = null,
    string? GoogleVolumeId = null);

public sealed record UpdateBookRequest(
    [property: StringLength(255)] string? Title = null,
    [property: StringLength(255)] string? Author = null,
    [property: Range(0, int.MaxValue)] int? PageCount = null,
    string[]? Topics = null,
    int? PublishedYear = null,
    string? Description = null,
    string? Thumbnail = null,
    string? GoogleVolumeId = null);

public sealed record BookResponse(
    Guid Id,
    string Title,
    string? Author,
    int PageCount,
    string[] Topics,
    int? PublishedYear,
    string? Description,
    string? Thumbnail);

// Minimal shapes for the Google Books volumes endpoint.
internal sealed record GoogleVolume(
    string Id,
    GoogleVolumeInfo? VolumeInfo);

internal sealed record GoogleVolumesResponse(
    GoogleVolume[]? Items);

internal sealed record GoogleVolumeInfo(
    string? Title,
    string[]? Authors,
    int? PageCount,
    string[]? Categories,
    GoogleImageLinks? ImageLinks,
    GoogleIndustryIdentifier[]? IndustryIdentifiers,
    string? PublishedDate,
    string? Description);

internal sealed record GoogleImageLinks(
    string? Thumbnail);

internal sealed record GoogleIndustryIdentifier(
    string? Type,
    string? Identifier);
