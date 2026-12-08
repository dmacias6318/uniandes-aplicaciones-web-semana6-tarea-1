using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using LoginSemana6.Models;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LoginSemana6.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController : ControllerBase
{
    private static readonly TimeSpan DuracionSesion = TimeSpan.FromMinutes(30);

    private readonly string _usuarioEsperado;
    private readonly string _claveEsperada;

    public AuthController(IConfiguration configuration)
    {
        _usuarioEsperado = configuration["Auth:Username"] ?? "admin";
        _claveEsperada = configuration["Auth:Password"] ?? "admin123";
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginRequest solicitud, CancellationToken cancellationToken)
    {
        if (!_coincide(solicitud.Username, _usuarioEsperado) ||
            !_coincide(solicitud.Password, _claveEsperada))
        {
            return Unauthorized(new ApiError(
                "credenciales_invalidas",
                "Usuario o contraseña incorrectos."));
        }

        var claims = new List<Claim>
        {
            new(ClaimTypes.Name, _usuarioEsperado)
        };

        var identidad = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);
        var principal = new ClaimsPrincipal(identidad);

        await HttpContext.SignInAsync(
            CookieAuthenticationDefaults.AuthenticationScheme,
            principal,
            new AuthenticationProperties
            {
                IsPersistent = false,
                ExpiresUtc = DateTimeOffset.UtcNow.Add(DuracionSesion)
            });

        return Ok(new
        {
            username = _usuarioEsperado,
            expiresInSeconds = (int)DuracionSesion.TotalSeconds
        });
    }

    [HttpGet("me")]
    [Authorize]
    public IActionResult Me()
    {
        return Ok(new { username = User.Identity?.Name });
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
        return NoContent();
    }

    private static bool _coincide(string? valor, string? esperado)
    {
        var bytesValor = Encoding.UTF8.GetBytes(valor ?? string.Empty);
        var bytesEsperado = Encoding.UTF8.GetBytes(esperado ?? string.Empty);

        return bytesValor.Length == bytesEsperado.Length
               && CryptographicOperations.FixedTimeEquals(bytesValor, bytesEsperado);
    }
}
