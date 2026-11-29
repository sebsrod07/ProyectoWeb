using System;
using System.Collections.Generic;

namespace Models;

public partial class Trabajadoresr
{
    public string CurpTrabajador { get; set; } = null!;

    public string PnombreTrabajador { get; set; } = null!;

    public string? SnombreTrabajador { get; set; }

    public string PapellidoTrabajador { get; set; } = null!;

    public string MapellidoTrabajador { get; set; } = null!;

    public string CorreoTrabajador { get; set; } = null!;

    public string? RfcTrabajador { get; set; }

    public virtual ICollection<Ingreso> Ingresos { get; set; } = new List<Ingreso>();
}
