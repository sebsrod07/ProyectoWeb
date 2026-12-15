using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Identity;
using DTOs;
using Contextos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Identity.Client.NativeInterop;
using Microsoft.AspNetCore.Http.HttpResults;

[ApiController]
[Route("/api/[controller]")]
public class vehiculosController : ControllerBase
{
    private readonly DbProyectoWebContext dbD;
    protected readonly IConfiguration config;

    public vehiculosController(DbProyectoWebContext _dbd, IConfiguration _config)
    {
        dbD = _dbd;
        config = _config;
    }

    [HttpPost("vehiculo")]
    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme, Roles = "usuario")]
    public async Task<IActionResult> solicitarRegistro([FromBody] VehiculoDTO V)
    {
        try
        {
            var correo = User.Identity?.Name;
            if (string.IsNullOrEmpty(correo))
                return Unauthorized("El token no contiene la información del usuario.");
            var CURP = await dbD.VerPropietarios.Where(
                p => p.Correo == correo
            ).Select(
                a => a.Curp
            ).FirstOrDefaultAsync();
            if (string.IsNullOrEmpty(CURP))
                throw new Exception("EL CURP NO EXISTE");
            if(dbD.Vehiculos.Where(v=>v.CurppropietarioVehiculo==CURP && v.EstatusVehiculo=="ALTA").ToList().Count()>=3)
            {
                return BadRequest("Alcanzaste el limite de vehiculos registrados permitidos");
            }
            await dbD.Database.ExecuteSqlInterpolatedAsync(
                @$"EXEC ingresarSolicitudVehiculo
                    {V.PlacaVehiculo},
                    {V.ColorVehiculo},
                    {V.ModeloVehiculo},
                    {V.FabricanteVehiculo},
                    {CURP},
                    {V.TipoVehiculo},
                    {V.NumeroSerieVehiculo};"
            );
            await dbD.SaveChangesAsync();
            return Ok();
        }
        catch (Exception ex)
        {
            string msj = ex.InnerException != null ? ex.InnerException.Message : ex.Message;
            return BadRequest(msj);
        }
    }

    [HttpPut("vehiculo/alta")]
    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme, Roles = "Gestion,Admin")]
    public async Task<IActionResult> altaVehiculo([FromQuery] string? placa)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(placa))
                return BadRequest("Debe proporcionar la placa del vehículo.");

            var placaTarget = placa.Trim().ToUpper();
            var vehiculo = await dbD.Vehiculos.FirstOrDefaultAsync(v => v.PlacaVehiculo == placaTarget || v.PlacaVehiculo.Trim() == placaTarget);
            if (vehiculo is null)
                return NotFound($"Vehículo con placa '{placaTarget}' no está registrado.");

            vehiculo.EstatusVehiculo = "ALTA";
            await dbD.SaveChangesAsync();
            return Ok(new { mensaje = $"Vehículo con placa {placaTarget} dado de alta exitosamente." });
        }
        catch (Exception ex)
        {
            return BadRequest(ex.InnerException is null ? ex.Message : ex.InnerException.Message);
        }
    }

    [HttpPut("vehiculo/baja")]
    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme, Roles = "Gestion,Admin")]
    public async Task<IActionResult> bajaVehiculo([FromQuery] string placa)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(placa))
                return BadRequest("Debe proporcionar la placa del vehículo.");

            var placaTarget = placa.Trim().ToUpper();
            var vehiculo = await dbD.Vehiculos.FirstOrDefaultAsync(v => v.PlacaVehiculo == placaTarget || v.PlacaVehiculo.Trim() == placaTarget);
            if (vehiculo is null)
                return NotFound($"Vehículo con placa '{placaTarget}' no está registrado.");

            vehiculo.EstatusVehiculo = "BAJA";
            await dbD.SaveChangesAsync();
            return Ok(new { mensaje = $"Vehículo con placa {placaTarget} dado de baja exitosamente." });
        }
        catch (Exception ex)
        {
            return BadRequest(ex.InnerException is null ? ex.Message : ex.InnerException.Message);
        }
    }

    [HttpGet]
    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme, Roles = "Gestion,Admin")]
    public async Task<IActionResult> getVehiculos(
        [FromQuery] string? estatus = null,
        [FromQuery] string? placa = null,
        [FromQuery] string? curp = null,
        [FromQuery] string? tipo = null)
    {
        try
        {
            
            var query = dbD.VerVehiculosPropietarios.AsQueryable();

            bool isGestionOrAdmin = User.IsInRole("Gestion") || User.IsInRole("Admin");

            if (!isGestionOrAdmin)
            {
                
            }

            if (!string.IsNullOrWhiteSpace(estatus))
            {
                var estatusUpper = estatus.Trim().ToUpper();
                query = query.Where(v => v.Estatus == estatusUpper || v.Estatus.Trim() == estatusUpper);
            }

            if (!string.IsNullOrWhiteSpace(placa))
            {
                var placaUpper = placa.Trim().ToUpper();
                query = query.Where(v => v.Placas.Contains(placaUpper));
            }

            if (!string.IsNullOrWhiteSpace(curp))
            {
                var curpUpper = curp.Trim().ToUpper();
                query = query.Where(v => v.Curp == curpUpper);
            }

            if (!string.IsNullOrWhiteSpace(tipo))
            {
                var tipoUpper = tipo.Trim().ToUpper();
                query = query.Where(v => v.Tipo.ToUpper() == tipoUpper);
            }

            var vehiculos = await query.ToListAsync();
            return Ok(vehiculos);
        }
        catch (Exception ex)
        {
            return BadRequest(ex.InnerException != null ? ex.InnerException.Message : ex.Message);
        }
    }
    [HttpGet("misVehiculos")]
    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme, Roles = "usuario")]

    public async Task<IActionResult> getVehiculosUsuario([FromQuery] string? estatus = null,
        [FromQuery] string? placa = null,
        [FromQuery] string? tipo = null)
    {
        try
        {
            var correo = User.Identity?.Name;
            if (string.IsNullOrEmpty(correo))
                return Unauthorized("El token no contiene la información del usuario.");
            var query = dbD.VerVehiculosPropietarios.AsQueryable();
            var CURP = await dbD.VerPropietarios
                        .Where(p => p.Correo == correo)
                        .Select(a => a.Curp)
                        .FirstOrDefaultAsync();
            query=query.Where(v=>v.Curp==CURP);
            if(string.IsNullOrEmpty(CURP))
                throw new Exception("Algo salio mal al obtener el CURP asociado a esta cuente\nIntentalo de nuevo mas tarde");

            if (!string.IsNullOrWhiteSpace(estatus))
            {
                var estatusUpper = estatus.Trim().ToUpper();
                query = query.Where(v => v.Estatus == estatusUpper || v.Estatus.Trim() == estatusUpper);
            }

            if (!string.IsNullOrWhiteSpace(placa))
            {
                var placaUpper = placa.Trim().ToUpper();
                query = query.Where(v => v.Placas.Contains(placaUpper));
            }
            if (!string.IsNullOrWhiteSpace(tipo))
            {
                var tipoUpper = tipo.Trim().ToUpper();
                query = query.Where(v => v.Tipo.ToUpper() == tipoUpper);
            }

            var vehiculos = await query.ToListAsync();
            if(vehiculos.Count()==00)
                return NoContent();
            return Ok(vehiculos);
        }
        catch (Exception ex)
        {

            return BadRequest(ex.InnerException != null ? ex.InnerException.Message : ex.Message);     
        }
        
        
    }
    [HttpPut("vehiculo")]
    [Authorize(AuthenticationSchemes =JwtBearerDefaults.AuthenticationScheme, Roles ="Gestion,Admin")]
    public async Task<IActionResult> putVehiculo(string? Color, string? Fabricante,string Tipo, string? Modelo, string Placa)
    {
        try
        {
            var Tipos=new List<String>  {"SEDAN", "MOTOCICLETA", "SUV", "PICKUP"};
            var vehiculo= await dbD.Vehiculos.FirstOrDefaultAsync(v=>v.PlacaVehiculo==Placa);
            if(vehiculo is null)
                return NotFound();
            if(!string.IsNullOrEmpty(Color))
                vehiculo.ColorVehiculo=Color;
            if(!string.IsNullOrEmpty(Fabricante))
                vehiculo.FabricanteVehiculo=Fabricante;
            if(!string.IsNullOrEmpty(Modelo))
                vehiculo.ModeloVehiculo=Modelo;
            if(!string.IsNullOrEmpty(Tipo))
            {
                if(!Tipos.Contains(Tipo))
                    throw new Exception($"El campo Tipo solo acepta los siguientes valores {string.Join(", ", Tipos)}");
                vehiculo.TipoVehiculo=Tipo;
            }
            await dbD.SaveChangesAsync();
            return Ok(new {mensaje="Los cambios se realizaron con exito"});
        }
        catch (Exception ex)
        {
            await dbD.SaveChangesAsync();
            return BadRequest(ex.InnerException is null?ex.Message:ex.InnerException.Message);
        }
    }
    [HttpDelete("Vehiculo")]
    [Authorize(AuthenticationSchemes =JwtBearerDefaults.AuthenticationScheme, Roles ="Admin,Gestion")]
    public async Task<IActionResult> deleteVehiculo(string placa)
    {
        try
        {
            var vehiculo=await dbD.Vehiculos.FirstOrDefaultAsync(v=>v.PlacaVehiculo==placa);
            if(vehiculo is null)
                return NotFound();
            if(await dbD.Ingresos.AnyAsync(i=>i.PlacasVehiculo==vehiculo.PlacaVehiculo))
                return Conflict(new{mensaje=$"No se puede eliminar el vehiculo con placas {vehiculo.PlacaVehiculo} debido a que tiene algun ingreso registrado."});
            dbD.Vehiculos.Remove(vehiculo);
            await dbD.SaveChangesAsync();
            return NoContent();
        }
        catch(Exception ex)
        {
            return BadRequest(ex.InnerException is null?ex.Message:ex.InnerException.Message);
        }


    }
}