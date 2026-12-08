using System.ComponentModel.DataAnnotations;

namespace LoginSemana6.Models;

public sealed record LoginRequest
{
    [Required(ErrorMessage = "El usuario es obligatorio.")]
    public string Username { get; init; } = string.Empty;

    [Required(ErrorMessage = "La contraseña es obligatoria.")]
    public string Password { get; init; } = string.Empty;
}
