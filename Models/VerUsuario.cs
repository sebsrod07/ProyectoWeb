using System;
using System.Collections.Generic;

namespace Models;

public partial class VerUsuario
{
    public string Curp { get; set; } = null!;

    public string Correo { get; set; } = null!;

    public string NombreCompleto { get; set; } = null!;

    public string? Rfc { get; set; }
}
