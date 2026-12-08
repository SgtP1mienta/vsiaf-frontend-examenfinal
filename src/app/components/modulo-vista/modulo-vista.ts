import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { GRUPOS_CONTABLES_VSIAF, ORGANISMOS_FINANCIADORES, PROCEDENCIAS_CI } from '../../core/data/vsiaf-catalogos';

interface ReporteGenerado {
  titulo: string;
  columnas: string[];
  filas: (string | number)[][];
  fecha: string;
  totalRegistros: number;
}

@Component({
  selector: 'app-modulo-vista',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './modulo-vista.html',
  styleUrls: ['./modulo-vista.scss']
})
export class ModuloVistaComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);
  private readonly STORAGE_KEY = 'vsiaf_modulos_data_v1';
  private readonly API_ACTIVOS = 'https://vsiaf-backend-examenfinal.onrender.com/api/activos';  modulo = '';
  mensaje = '';

    posVentanaUnidad = { x: 0, y: 0 };

    posVentanaActivos = { x: 0, y: 0 };

  iniciarArrastreActivos(event: MouseEvent): void {
    event.preventDefault();
    const startX = event.clientX - this.posVentanaActivos.x;
    const startY = event.clientY - this.posVentanaActivos.y;

    const onMouseMove = (e: MouseEvent) => {
      this.posVentanaActivos = {
        x: e.clientX - startX,
        y: e.clientY - startY
      };
    };

    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }

    // --- VENTANA EMERGENTE (MODAL) DE ERRORES, AVISOS Y CONFIRMACIONES ---
  dialogo = {
    visible: false,
    tipo: 'error' as 'error' | 'info' | 'confirm',
    titulo: 'V.S.I.A.F.',
    mensaje: '',
    accionConfirmar: null as (() => void) | null
  };

  mostrarError(mensaje: string, titulo = 'Error de Validación'): void {
    this.dialogo = { visible: true, tipo: 'error', titulo, mensaje, accionConfirmar: null };
  }

  mostrarAviso(mensaje: string, titulo = 'Información'): void {
    this.dialogo = { visible: true, tipo: 'info', titulo, mensaje, accionConfirmar: null };
  }

  mostrarConfirmacion(mensaje: string, onConfirm: () => void, titulo = 'Confirmación'): void {
    this.dialogo = { visible: true, tipo: 'confirm', titulo, mensaje, accionConfirmar: onConfirm };
  }

  aceptarDialogo(): void {
    const fn = this.dialogo.accionConfirmar;
    this.dialogo.visible = false;
    this.dialogo.accionConfirmar = null;
    if (fn) fn();
  }

  cerrarDialogo(): void {
    this.dialogo.visible = false;
    this.dialogo.accionConfirmar = null;
  }

  iniciarArrastreVentana(event: MouseEvent): void {
    event.preventDefault();
    const startX = event.clientX - this.posVentanaUnidad.x;
    const startY = event.clientY - this.posVentanaUnidad.y;

    const onMouseMove = (e: MouseEvent) => {
      this.posVentanaUnidad = {
        x: e.clientX - startX,
        y: e.clientY - startY
      };
    };

    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }
  // --- 6. OPERACIONES AVANZADAS DE ACTIVOS FIJOS (Manual págs. 27-29) ---
  motivosBaja = [
    'Disposición definitiva de bienes',
    'Hurto, robo o pérdida fortuita',
    'Mermas',
    'Siniestros',
    'ERROR DE TRANSCRIPCION'
  ];

  historialTransferencias: any[] = [];
  historialRevaluos: any[] = [];
  historialBajas: any[] = [];

  // A) Transferencia de Activo Fijo (entre oficinas/responsables o entre unidades)
  transferirActivoSeguro(
    activo: any,
    destino: {
      nuevaUnidad?: string;
      nuevaOficinaCodigo: number;
      nuevoResponsableCodigo: number;
      nuevoAuxiliarCodigo?: number;
    }
  ): boolean {
    if (!activo) {
      this.mostrarError('No hay ningún activo seleccionado para transferir.');
      return false;
    }
    if (activo.estadoRegistro === 'BAJA') {
      this.mostrarError('No se puede transferir un activo que ya fue dado de BAJA.');
      return false;
    }
    if (!destino.nuevaOficinaCodigo || !destino.nuevoResponsableCodigo) {
      this.mostrarError('Debe seleccionar la Nueva Oficina y el Nuevo Responsable.');
      return false;
    }

    const cambiaUnidad = Boolean(destino.nuevaUnidad && destino.nuevaUnidad !== activo.unidadCodigo);
    if (cambiaUnidad && !destino.nuevoAuxiliarCodigo) {
      this.mostrarError('Al transferir entre Unidades Administrativas, debe seleccionar el Auxiliar Contable.');
      return false;
    }

    // Evita transferir al mismo destino sin cambios
    const mismaOficina = Number(destino.nuevaOficinaCodigo) === Number(activo.oficinaCodigo);
    const mismoResp = Number(destino.nuevoResponsableCodigo) === Number(activo.responsableCodigo);
    if (!cambiaUnidad && mismaOficina && mismoResp) {
      this.mostrarError('El activo ya se encuentra asignado a esa misma Oficina y Responsable.');
      return false;
    }

    // Registrar historial para Rep. 8 (Reporte de Transferencia de Activos)
    this.historialTransferencias.unshift({
      fecha: new Date().toLocaleDateString('es-BO'),
      codigoActivo: activo.codigo,
      descripcion: activo.descripcion,
      unidadAnterior: activo.unidadCodigo || '',
      oficinaAnterior: activo.oficinaCodigo,
      responsableAnterior: activo.responsableCodigo,
      unidadNueva: destino.nuevaUnidad || activo.unidadCodigo || '',
      oficinaNueva: Number(destino.nuevaOficinaCodigo),
      responsableNuevo: Number(destino.nuevoResponsableCodigo)
    });

    if (cambiaUnidad) {
      activo.unidadCodigo = destino.nuevaUnidad;
      activo.auxiliarCodigo = Number(destino.nuevoAuxiliarCodigo);
    }
    activo.oficinaCodigo = Number(destino.nuevaOficinaCodigo);
    activo.responsableCodigo = Number(destino.nuevoResponsableCodigo);

    this.guardarDatos();

    // Persistir transferencia en el backend (Render / PostgreSQL)
    const identificador = activo.id ?? activo.codigo;
    this.http.put(`${this.API_ACTIVOS}/${encodeURIComponent(identificador)}`, activo).subscribe({
      next: (resp: any) => {
        if (resp) {
          Object.assign(activo, resp);
          this.guardarDatos();
        }
      },
      error: (err) => {
        console.error('Error al actualizar transferencia en el backend:', err);
      }
    });

    this.mensaje = `Activo "${activo.codigo}" transferido correctamente.`;
    this.mostrarAviso(this.mensaje, 'Transferencia Exitosa');
    return true;
  }

  // B) Revalúo Técnico (Manual págs. 27-28)
  revaluarActivoSeguro(
    activo: any,
    datos: {
      fechaRevaluo: string;
      nuevoCosto: number;
      nuevaVidaUtil: number;
      disposicionRespaldo: string;
      motivo: string;
      ufvActual: number;
    }
  ): boolean {
    if (!activo) {
      this.mostrarError('No hay ningún activo seleccionado para revaluar.');
      return false;
    }
    if (activo.estadoRegistro !== 'APROBADO') {
      this.mostrarError('Solo se puede aplicar Revalúo Técnico a activos en estado APROBADO.');
      return false;
    }
    if (!datos.fechaRevaluo) {
      this.mostrarError('La fecha de revalúo técnico es obligatoria.');
      return false;
    }
    if (!datos.nuevoCosto || Number(datos.nuevoCosto) <= 0) {
      this.mostrarError('El NUEVO COSTO debe ser mayor a 0.');
      return false;
    }
    if (!datos.nuevaVidaUtil || Number(datos.nuevaVidaUtil) <= 0) {
      this.mostrarError('Los NUEVOS AÑOS DE VIDA ÚTIL deben ser mayores a 0.');
      return false;
    }
    if (!String(datos.disposicionRespaldo || '').trim()) {
      this.mostrarError('La DISPOSICIÓN DE RESPALDO legal es obligatoria para el revalúo técnico.');
      return false;
    }

    // Guardar historial para "Ver Anteriores" y Rep. 12
    this.historialRevaluos.unshift({
      codigoActivo: activo.codigo,
      descripcion: activo.descripcion,
      fechaRevaluo: datos.fechaRevaluo,
      viejoCosto: activo.costoInicial,
      nuevoCosto: Number(datos.nuevoCosto),
      vidaUtilAnterior: activo.vidaUtil,
      nuevaVidaUtil: Number(datos.nuevaVidaUtil),
      disposicionRespaldo: datos.disposicionRespaldo.trim(),
      motivo: String(datos.motivo || '').trim(),
      ufvActual: Number(datos.ufvActual) || 0
    });

    activo.costoInicial = Number(datos.nuevoCosto);
    activo.valorActual = Number(datos.nuevoCosto);
    activo.valorNeto = Number(datos.nuevoCosto);
    activo.vidaUtil = Number(datos.nuevaVidaUtil);
    activo.depAcumulada = 0;
    activo.depGestion = 0;
    activo.tieneRevaluos = true;

    this.guardarDatos();
    this.mensaje = `Revalúo técnico aplicado al activo "${activo.codigo}".`;
    this.mostrarAviso(this.mensaje, 'Revalúo Registrado');
    return true;
  }

  // C) Dar de Baja (D.S. 0181 y Error de Transcripción - Manual págs. 28-29)
  darDeBajaActivoSeguro(
    activo: any,
    datos: {
      fechaBaja: string;
      disposicionRespaldo: string;
      motivo: string;
      observaciones: string;
      ufvBaja: number;
    },
    onExito?: () => void
  ): void {
    if (!activo) {
      this.mostrarError('No hay ningún activo seleccionado para dar de baja.');
      return;
    }
    if (activo.estadoRegistro === 'BAJA') {
      this.mostrarError('Este activo ya se encuentra dado de BAJA.');
      return;
    }
    if (activo.estadoRegistro !== 'APROBADO') {
      this.mostrarError('Los activos en estado ELABORADO deben depurarse con el botón Eliminar, no con Dar de Baja.');
      return;
    }
    if (!datos.fechaBaja) {
      this.mostrarError('La fecha de baja es obligatoria.');
      return;
    }
    if (!datos.motivo) {
      this.mostrarError('Debe seleccionar un MOTIVO DE LA BAJA.');
      return;
    }

    const esErrorTranscripcion = datos.motivo === 'ERROR DE TRANSCRIPCION';
    if (!esErrorTranscripcion && !String(datos.disposicionRespaldo || '').trim()) {
      this.mostrarError('La DISPOSICIÓN DE RESPALDO es obligatoria para dar de baja un bien (D.S. 0181).');
      return;
    }

    const notaExtra = esErrorTranscripcion
      ? '\n\nNota: Este tipo de baja se utiliza únicamente para depuración de registros erróneos.'
      : '';

    this.mostrarConfirmacion(
      `¿Confirma DAR DE BAJA el activo "${activo.codigo}" por motivo: ${datos.motivo}?${notaExtra}`,
      () => {
        // Guardar historial para "Ver Bajas", Rep. 9 y Rep. 14
        this.historialBajas.unshift({
          codigoActivo: activo.codigo,
          descripcion: activo.descripcion,
          fechaBaja: datos.fechaBaja,
          disposicionRespaldo: String(datos.disposicionRespaldo || '').trim(),
          motivo: datos.motivo,
          observaciones: String(datos.observaciones || '').trim(),
          ufvBaja: Number(datos.ufvBaja) || 0,
          valorNetoBaja: activo.valorNeto || 0
        });

        activo.estadoRegistro = 'BAJA';
        this.guardarDatos();
        this.mensaje = `Activo "${activo.codigo}" dado de BAJA (${datos.motivo}).`;
        if (onExito) onExito();
        this.mostrarAviso(this.mensaje, 'Baja Registrada');
      },
      'Confirmar Baja de Activo'
    );
  }


  // --- 5. ADMINISTRADORES: CIERRE DE GESTIÓN Y SEGURIDAD ---
  gestionCerradaModoLectura = false;
  gestionSeleccionadaCambio = '';

  // A) Cierre de Gestión (Manual págs. 31-32)
  cerrarGestionSeguro(): void {
    if (this.gestionCerradaModoLectura) {
      alert('Se encuentra visualizando una GESTIÓN CERRADA. Debe volver a la gestión ACTUAL para operar.');
      return;
    }

    if (!confirm('¿Es usted el único usuario del sistema?')) return;

    // Bloqueo obligatorio si existen activos en estado ELABORADO
    if (!this.puedeCerrarGestion()) return;

    const gestionActual = Number(this.gestionActiva) || new Date().getFullYear();
    if (!confirm(`¿Está seguro de CERRAR LA GESTIÓN ${gestionActual}?`)) return;

    // 1. Generar respaldo automático SIAF{gestion}.ZIP
    const nombreBackup = `SIAF${gestionActual}.ZIP`;
    const ahora = new Date();
    this.backups = this.backups || [];
    this.backups.unshift({
      archivo: nombreBackup,
      dia: ahora.toLocaleDateString('es-BO'),
      hora: ahora.toLocaleTimeString('es-BO', { hour12: false }),
      usuario: 'admin',
      descripcion: `Cierre automático de gestión ${gestionActual}`,
      snapshot: this.crearSnapshotActual()
    });

    // 2. Registrar la gestión cerrada y avanzar a la siguiente
    this.gestionesDisponibles = this.gestionesDisponibles || [];
    if (!this.gestionesDisponibles.includes(String(gestionActual))) {
      this.gestionesDisponibles.unshift(String(gestionActual));
    }

    this.gestionActiva = String(gestionActual + 1);
    this.guardarDatos();

    alert(`BACKUP: Respaldo de SIAF${gestionActual} concluido satisfactoriamente.`);
    this.mensaje = `Gestión ${gestionActual} cerrada. Nueva gestión vigente: ${this.gestionActiva}.`;
  }

  // B) Cambio de Gestión (Manual págs. 33-35)
  cambiarGestionSeguro(destino: string): void {
    if (!destino) {
      alert('Debe seleccionar una gestión cerrada o ACTUAL.');
      return;
    }

    if (!confirm('¿Es usted el único usuario del sistema?')) return;

    const etiqueta = destino === 'ACTUAL' ? 'ACTUAL' : `SIAF${destino}`;
    if (!confirm(`¿Sobreescribir la base con el backup ${etiqueta}?`)) return;

    if (destino === 'ACTUAL') {
      this.gestionCerradaModoLectura = false;
      localStorage.removeItem('vsiaf_gestion_cerrada');
      this.mensaje = `Retorno a la gestión vigente (${this.gestionActiva}).`;
    } else {
      this.gestionCerradaModoLectura = true;
      localStorage.setItem('vsiaf_gestion_cerrada', destino);
      this.mensaje = `Visualizando GESTIÓN CERRADA (${destino}) en modo solo lectura.`;
    }

    alert('Recuperación de datos concluida.\nSe debe reiniciar el sistema.');
  }

  // C) Seguridad: CRUD de Usuarios (Manual págs. 8 y 40-41)
  guardarUsuarioSeguro(
    form: { usuario: string; password: string; nombreCompleto: string; descripcion: string; tipo: 'Administrador' | 'Operador' },
    esNuevo: boolean
  ): boolean {
    const user = String(form.usuario || '').trim();
    const pass = String(form.password || '').trim();
    const nombre = String(form.nombreCompleto || '').trim();

    if (!user) {
      alert('El nombre de USUARIO es obligatorio.');
      return false;
    }
    if (!pass) {
      alert('La CONTRASEÑA ASIGNADA es obligatoria.');
      return false;
    }
    if (user.toLowerCase() === 'admin' && pass.toLowerCase() === 'admin') {
      alert('Por seguridad (Manual vSIAF 2.0), debe cambiar la contraseña por defecto del administrador.');
      return false;
    }
    if (!nombre) {
      alert('El NOMBRE COMPLETO es obligatorio.');
      return false;
    }

    this.usuariosSeguridad = this.usuariosSeguridad || [];

    // Anti-duplicidad (evita 409)
    const existe = this.usuariosSeguridad.some(
      (u: any) => String(u.usuario).toLowerCase() === user.toLowerCase()
    );
    if (esNuevo && existe) {
      alert(`Error de duplicidad (409): El usuario "${user}" ya existe.`);
      return false;
    }

    if (esNuevo) {
      this.usuariosSeguridad.push({
        usuario: user,
        password: pass,
        nombreCompleto: nombre,
        descripcion: String(form.descripcion || '').trim(),
        tipo: form.tipo || 'Operador'
      });
      this.mensaje = `Usuario "${user}" (${form.tipo}) creado correctamente.`;
    } else {
      const actual = this.usuariosSeguridad.find(
        (u: any) => String(u.usuario).toLowerCase() === user.toLowerCase()
      );
      if (actual) {
        actual.password = pass;
        actual.nombreCompleto = nombre;
        actual.descripcion = String(form.descripcion || '').trim();
        actual.tipo = form.tipo;
      }
      this.mensaje = `Usuario "${user}" actualizado correctamente.`;
    }

    this.guardarDatos();
    return true;
  }

 // --- CRUD ACTIVOS FIJOS (Manual vSIAF 2.0, págs. 24-30) ---
  guardarActivoSeguro(activoForm: any, esNuevo: boolean): boolean {
    const error = this.validarActivoFijo(activoForm, esNuevo);
    if (error) {
      this.mostrarError(error, 'Validación de Activo Fijo');
      return false;
    }

    const codLimpio = String(activoForm.codigo).trim().toUpperCase();

    if (esNuevo) {
      const costo = Number(activoForm.costoInicial) || 0;
      const nuevoActivo = {
        ...activoForm,
        codigo: codLimpio,
        costoInicial: costo,
        valorActual: costo,
        valorNeto: costo,
        dias: 0,
        depGestion: 0,
        depAcumulada: 0,
        tieneRevaluos: false,
        estadoRegistro: 'ELABORADO' // Todo alta nueva nace en ELABORADO
      };
      this.activos.push(nuevoActivo);
      this.http.post(this.API_ACTIVOS, nuevoActivo).subscribe();
      this.mensaje = `Activo fijo "${codLimpio}" registrado en estado ELABORADO.`;
    } else {
      const existente = this.activos.find(
        (a: any) => String(a.codigo).trim().toUpperCase() === codLimpio
      );
      if (!existente) {
        this.mostrarError(`No se encontró el activo con código "${codLimpio}".`);
        return false;
      }

      if (existente.estadoRegistro === 'BAJA') {
        this.mostrarError('No se puede modificar un activo que fue dado de BAJA.');
        return false;
      }

      if (existente.estadoRegistro === 'APROBADO') {
        // Regla Manual pág. 26: en APROBADO solo se permite modificar información literal
        existente.descripcion = String(activoForm.descripcion || '').trim();
        existente.estadoActivo = activoForm.estadoActivo;
        existente.observaciones = String(activoForm.observaciones || '').trim();
        existente.codigoAdi = activoForm.codigoAdi;
        existente.idBien = activoForm.idBien;
        existente.rube = activoForm.rube;
        existente.nroConvenio = activoForm.nroConvenio;
        this.mensaje = `Datos literales del activo APROBADO "${codLimpio}" actualizados.`;
      } else {
        // En ELABORADO se puede modificar todo excepto el código
        Object.assign(existente, { ...activoForm, codigo: existente.codigo });
        this.mensaje = `Activo "${codLimpio}" modificado correctamente.`;
      }

      this.http.put(`${this.API_ACTIVOS}/${encodeURIComponent(codLimpio)}`, existente).subscribe();
    }

    this.guardarDatos();
    this.mostrarAviso(this.mensaje, 'Activo Fijo Guardado');
    return true;
  }

  aprobarActivoSeguro(activo: any, onExito?: () => void): void {
    if (!activo) {
      this.mostrarError('No hay ningún activo seleccionado para aprobar.');
      return;
    }
    if (activo.estadoRegistro === 'APROBADO') {
      this.mostrarAviso(`El activo "${activo.codigo}" ya se encuentra APROBADO.`);
      return;
    }
    if (activo.estadoRegistro === 'BAJA') {
      this.mostrarError('No se puede aprobar un activo que fue dado de BAJA.');
      return;
    }

    const error = this.validarActivoFijo(activo, false);
    if (error) {
      this.mostrarError(`No se puede aprobar el activo:\n${error}`, 'Error al Aprobar');
      return;
    }

    this.mostrarConfirmacion(
      `¿Confirma APROBAR definitivamente el activo "${activo.codigo}"?\n\nUna vez aprobado no podrá eliminarse y sus datos contables quedarán bloqueados.`,
      () => {
        activo.estadoRegistro = 'APROBADO';
        this.http.put(`${this.API_ACTIVOS}/${encodeURIComponent(activo.codigo)}/aprobar`, {}).subscribe();
        this.guardarDatos();
        this.mensaje = `Activo "${activo.codigo}" APROBADO oficialmente.`;
        if (onExito) onExito();
        this.mostrarAviso(this.mensaje, 'Activo Aprobado');
      },
      'Confirmar Aprobación'
    );
  }

  duplicarActivoSeguro(activoOrigen: any, nuevoCodigo: string): boolean {
    if (!activoOrigen) {
      this.mostrarError('No hay ningún activo seleccionado para duplicar.');
      return false;
    }

    const cod = String(nuevoCodigo || '').trim().toUpperCase();
    if (!cod) {
      this.mostrarError('Debe ingresar un Nuevo Código para duplicar el activo.');
      return false;
    }

    if (this.activos.some((a: any) => String(a.codigo).trim().toUpperCase() === cod)) {
      this.mostrarError(`Error de duplicidad (409): El código "${cod}" ya existe.`);
      return false;
    }

    const copia = JSON.parse(JSON.stringify(activoOrigen));
    const costo = Number(copia.costoInicial) || 0;
    const duplicado = {
      ...copia,
      codigo: cod,
      valorActual: costo,
      valorNeto: costo,
      dias: 0,
      depGestion: 0,
      depAcumulada: 0,
      tieneRevaluos: false,
      estadoRegistro: 'ELABORADO'
    };

    this.activos.push(duplicado);
    this.http.post(this.API_ACTIVOS, duplicado).subscribe();
    this.guardarDatos();
    this.mensaje = `Activo duplicado con código "${cod}" en estado ELABORADO.`;
    this.mostrarAviso(this.mensaje, 'Duplicado Exitoso');
    return true;
  }

  eliminarActivoSeguro(activo: any, onExito?: () => void): void {
    if (!activo) {
      this.mostrarError('No hay ningún activo seleccionado para eliminar.');
      return;
    }
    if (!this.puedeEliminarActivo(activo)) return;

    this.mostrarConfirmacion(
      `¿Está seguro de eliminar el activo "${activo.codigo}" (en estado ELABORADO)?`,
      () => {
        this.activos = this.activos.filter((a: any) => a.codigo !== activo.codigo);
        this.http.delete(`${this.API_ACTIVOS}/${encodeURIComponent(activo.codigo)}`).subscribe();
        this.guardarDatos();
        this.mensaje = `Activo "${activo.codigo}" eliminado correctamente.`;
        if (onExito) onExito();
        this.mostrarAviso(this.mensaje, 'Activo Eliminado');
      },
      'Confirmar Eliminación'
    );
  }

  // Catálogos para los selects del HTML (si aún no los expusiste en la clase)
  organismosFinanciadores = ORGANISMOS_FINANCIADORES;
  procedenciasCi = PROCEDENCIAS_CI;

  // --- CRUD OFICINAS (Manual vSIAF 2.0, págs. 20-21) ---
  guardarOficinaSegura(nombre: string, observacion: string, codigoEditar?: number): boolean {
    const nombreLimpio = String(nombre || '').trim().toUpperCase();
    if (!nombreLimpio) {
      alert('El nombre de la Oficina es obligatorio.');
      return false;
    }

    const duplicada = this.oficinas.some(
      (o: any) => String(o.nombre).trim().toUpperCase() === nombreLimpio && o.codigo !== codigoEditar
    );
    if (duplicada) {
      alert(`Error de duplicidad (409): Ya existe una oficina llamada "${nombreLimpio}".`);
      return false;
    }

    if (codigoEditar) {
      const ofi = this.oficinas.find((o: any) => o.codigo === codigoEditar);
      if (ofi) {
        ofi.nombre = nombreLimpio;
        ofi.observacion = String(observacion || '').trim();
      }
      this.mensaje = `Oficina "${nombreLimpio}" modificada correctamente.`;
    } else {
      const nuevoCod = this.oficinas.length > 0
        ? Math.max(...this.oficinas.map((o: any) => Number(o.codigo) || 0)) + 1
        : 1;
      this.oficinas.push({
        codigo: nuevoCod,
        nombre: nombreLimpio,
        observacion: String(observacion || '').trim(),
        estado: 'ACTIVO',
        responsables: []
      });
      this.mensaje = `Oficina "${nombreLimpio}" creada con código ${nuevoCod}.`;
    }

    this.guardarDatos();
    return true;
  }

  cambiarEstadoOficinaSeguro(oficina: any, nuevoEstado: 'ACTIVO' | 'INACTIVO'): void {
    if (!oficina) return;
    if (nuevoEstado === 'INACTIVO' && !this.puedeInactivarOficina(oficina.codigo)) return;

    oficina.estado = nuevoEstado;
    this.guardarDatos();
    this.mensaje = `Oficina "${oficina.nombre}" marcada como ${nuevoEstado}.`;
  }

  // --- CRUD RESPONSABLES (Manual vSIAF 2.0, pág. 21) ---
  guardarResponsableSeguro(oficina: any, resp: { nombre: string; cargo: string; ci: string; expedido: string }, codigoEditar?: number): boolean {
    if (!oficina) {
      alert('Debe seleccionar una Oficina primero.');
      return false;
    }

    const error = this.validarResponsable(resp);
    if (error) {
      alert(error);
      return false;
    }

    const ciLimpio = String(resp.ci).trim().toUpperCase();
    const ciDuplicado = (oficina.responsables || []).some(
      (r: any) => String(r.ci || '').trim().toUpperCase() === ciLimpio && r.codigo !== codigoEditar
    );
    if (ciDuplicado) {
      alert(`Error de duplicidad (409): Ya existe un responsable con el CI "${ciLimpio}" en esta oficina.`);
      return false;
    }

    if (codigoEditar) {
      const r = oficina.responsables.find((x: any) => x.codigo === codigoEditar);
      if (r) {
        r.nombre = resp.nombre.trim().toUpperCase();
        r.cargo = resp.cargo.trim().toUpperCase();
        r.ci = ciLimpio;
        r.expedido = resp.expedido;
      }
      this.mensaje = `Responsable "${resp.nombre}" actualizado.`;
    } else {
      const nuevoCod = oficina.responsables.length > 0
        ? Math.max(...oficina.responsables.map((r: any) => Number(r.codigo) || 0)) + 1
        : 1;
      oficina.responsables.push({
        codigo: nuevoCod,
        nombre: resp.nombre.trim().toUpperCase(),
        cargo: resp.cargo.trim().toUpperCase(),
        ci: ciLimpio,
        expedido: resp.expedido,
        estado: 'ACTIVO'
      });
      this.mensaje = `Responsable "${resp.nombre}" registrado correctamente.`;
    }

    this.guardarDatos();
    return true;
  }

  cambiarEstadoResponsableSeguro(resp: any, nuevoEstado: 'ACTIVO' | 'INACTIVO'): void {
    if (!resp) return;
    if (nuevoEstado === 'INACTIVO' && !this.puedeInactivarResponsable(resp.codigo)) return;

    resp.estado = nuevoEstado;
    this.guardarDatos();
    this.mensaje = `Responsable "${resp.nombre}" marcado como ${nuevoEstado}.`;
  }

 // 1. ACTIVOS FIJOS
  activos: any[] = [];
  activoIdx = -1;
  modoActivo: 'LECTURA' | 'NUEVO' | 'MODIFICAR' | 'TRANSFERIR' = 'LECTURA';

  estadosBien = ['Bueno', 'Regular', 'Malo'];
  orgFinanciadores = [
    { codigo: '000', nombre: 'NC' },
    { codigo: '111', nombre: 'Tesoro General de la Nación' },
    { codigo: '112', nombre: 'Tesoro General de la Nación - Papeles' },
    { codigo: '113', nombre: 'Tesoro General de la Nación - Coparticipación Tributaria' },
    { codigo: '114', nombre: 'Recursos de Contravalor' },
    { codigo: '115', nombre: 'Donaciones - HIPC II' },
    { codigo: '116', nombre: 'T.G.N. - Fondo de Compensación Departamental' },
    { codigo: '117', nombre: 'T.G.N.-Impuesto Especial a los Hidrocarburos y sus Derivados' },
    { codigo: '119', nombre: 'T.G.N. - Impuesto Directo a los Hidrocarburos' },
    { codigo: '120', nombre: 'T.G.N. - Impuesto a la Participación en Juegos' },
    { codigo: '129', nombre: 'Otros Organismos Financiadores del Gobierno' },
    { codigo: '210', nombre: 'Rec.Específ. de Municipalidades e Indígena Originario Campes' },
    { codigo: '220', nombre: 'Regalías' },
    { codigo: '230', nombre: 'Otros Recursos Específicos' },
    { codigo: '311', nombre: 'Asociación Latinoamericana de Integración' },
    { codigo: '312', nombre: 'Centro Interamericano de Agricultura Tropical' },
    { codigo: '313', nombre: 'Comisión Económica para América Latina' },
    { codigo: '314', nombre: 'Corporación Andina de Fomento' },
    { codigo: '315', nombre: 'Fondo Andino de Reserva' },
    { codigo: '316', nombre: 'Instituto Interamericano de Cooperación Agrícola' },
    { codigo: '317', nombre: 'Comunidad Andina de Naciones' },
    { codigo: '318', nombre: 'Organización de los Estados Americanos' },
    { codigo: '319', nombre: 'Organización Latinoamericana de Energía' },
    { codigo: '321', nombre: 'Organización Panamericana de Salud' },
    { codigo: '322', nombre: 'Sistema Económico Latinoamericano' },
    { codigo: '323', nombre: 'Fondo de Des.de Pueblos Indígenas de América Lat.y El Caribe' },
    { codigo: '341', nombre: 'Centro NN.UU. para los Asentamientos Humanos' },
    { codigo: '342', nombre: 'Conferencia de las NN.UU. sobre Comercio y Desarrollo' },
    { codigo: '348', nombre: 'Organización de Aviación Civil Internacional' },
    { codigo: '349', nombre: 'Organización de las NN.UU. para el Desarrollo Industrial' },
    { codigo: '351', nombre: 'Org. de las NN.UU. para la Agricultura y la Alimentación' },
    { codigo: '352', nombre: 'Org. de las NN.UU. para la Educación, Ciencia y la Cultura' },
    { codigo: '353', nombre: 'Organización Internacional de Energía Atómica' },
    { codigo: '354', nombre: 'Organización Internacional del Trabajo' },
    { codigo: '355', nombre: 'Organización Mundial de la Salud' },
    { codigo: '356', nombre: 'Organización Mundial de Meteorología' },
    { codigo: '357', nombre: 'Programa de las NN.UU. para el Desarrollo' },
    { codigo: '358', nombre: 'Programa de NN.UU. para el Medio Ambiente' },
    { codigo: '359', nombre: 'Unión Internacional de Telecomunicaciones' },
    { codigo: '361', nombre: 'Unión Postal Universal' },
    { codigo: '362', nombre: 'Universidad de las Naciones Unidas' },
    { codigo: '371', nombre: 'Unión Europea' },
    { codigo: '372', nombre: 'Consejo de Asistencia Mutua Económica' },
    { codigo: '373', nombre: 'Organization of the Petroleum Exporting Countries' },
    { codigo: '374', nombre: 'Programa Mundial de Alimentos' },
    { codigo: '375', nombre: 'Organización Internacional para las Migraciones' },
    { codigo: '376', nombre: 'Fondo de NNUU para el Desarrollo y la Capitalización' },
    { codigo: '377', nombre: 'Prog. de las NNUU para la Fiscalización Internal. de Drogas' },
    { codigo: '378', nombre: 'Fondo de las NNUU para el Desarrollo de la Mujer' },
    { codigo: '379', nombre: 'Fondo Rotativo de las NNUU para la Exploración de Rec. Nat.' },
    { codigo: '381', nombre: 'Fondo de Ayuda al Desarrollo (España)' },
    { codigo: '382', nombre: 'Fondo de Ayuda al Equipamiento (España)' },
    { codigo: '383', nombre: 'Fondo de Integración y Desarrollo Bolivia-Argentina' },
    { codigo: '384', nombre: 'Fondo Nórdico para el Desarrollo' },
    { codigo: '386', nombre: 'Organización Internacional de Maderas Tropicales' },
    { codigo: '411', nombre: 'Banco Interamericano de Desarrollo' },
    { codigo: '417', nombre: 'Banco de Importaciones - Exportaciones Japón' },
    { codigo: '418', nombre: 'Banco de Importaciones - Exportaciones Corea' },
    { codigo: '419', nombre: 'Banco de Importaciones - Exportaciones (EE. UU.)' },
    { codigo: '420', nombre: 'Corporación Financiera Internacional (BM)' },
    { codigo: '421', nombre: 'Organismo Multilateral de Garantía de Inversiones (BM)' },
    { codigo: '511', nombre: 'Agencia Canadiense para el Desarrollo Internacional' },
    { codigo: '512', nombre: 'Agencia de Cooperación Internacional del Japón' },
    { codigo: '513', nombre: 'Agencia de los EE.UU. para el Desarrollo' },
    { codigo: '514', nombre: 'Asistencia Internacional Danesa para el Desarrollo' },
    { codigo: '515', nombre: 'Agencia Suiza para el Desarrollo y la Cooperación' },
    { codigo: '516', nombre: 'Instituto Alemán de Crédito para la Reconstrucción' },
    { codigo: '517', nombre: 'Agencia de Cooperación Técnica de la República Alemana' },
    { codigo: '518', nombre: 'Banco de Cooperación Internacional del Japón' },
    { codigo: '519', nombre: 'Dir.Gen. de Cooperación Internacional /Coop. Técnica Belga' }
  ];

  formActivo: any = this.crearActivoVacio();

  // Modal de Búsqueda
  mostrarModalBuscarActivo = false;
  filtroBusqActivo = {
    grupoCodigo: '',
    auxiliarCodigo: '',
    oficinaCodigo: '',
    responsableCodigo: '',
    codigo: '',
    costo: '',
    estadoRegistro: ''
  };
  resultadosBusqActivo: { activo: any; idx: number }[] = [];
  busqSeleccionadoIdx = -1;

  // Modal de Duplicar
  mostrarModalDuplicar = false;
  nuevoCodigoDuplicar = '';

  // Modal de Transferencia (Estilo vSIAF)
  mostrarModalTransferir = false;
  formTransferir = {
    unidadActualTexto: '',
    oficinaActualTexto: '',
    responsableActualTexto: '',
    nuevaUnidad: '',
    nuevaOficinaCodigo: null as number | null,
    nuevoResponsableCodigo: null as number | null,
    nuevoAuxiliarCodigo: null as number | null
  };
  responsablesTransferir: any[] = [];
  auxiliaresTransferir: any[] = [];

  get cambiaUnidadTransferir(): boolean {
    const actual = this.activos[this.activoIdx];
    const unidadActual = actual?.unidadCodigo || '';
    return Boolean(this.formTransferir.nuevaUnidad && this.formTransferir.nuevaUnidad !== unidadActual);
  }

  crearActivoVacio() {
    const hoy = new Date();
    return {
      codigo: '',
      codigoAdi: '',
      incDia: String(hoy.getDate()).padStart(2, '0'),
      incMes: String(hoy.getMonth() + 1).padStart(2, '0'),
      incAnio: String(hoy.getFullYear()),
      ufvIncorporacion: 2.35998,
      descripcion: '',
      grupoCodigo: null as number | null,
      auxiliarCodigo: null as number | null,
      oficinaCodigo: null as number | null,
      responsableCodigo: null as number | null,
      cargo: '',
      estadoActivo: 'Bueno',
      observaciones: '',
      depreciar: true,
      actualizar: true,
      estadoRegistro: 'ELABORADO' as 'ELABORADO' | 'APROBADO' | 'BAJA',
      idBien: '',
      orgFinanciador: '111',
      nroConvenio: '',
      costoInicial: 0,
      depAcuInicial: 0,
      factorActual: 1.0,
      valorActual: 0,
      vidaAnios: 0,
      vidaDias: 0,
      porcDeprecia: 0,
      depGestion: 0,
      depAcumulada: 0,
      valorNeto: 0,
      calcDia: String(hoy.getDate()).padStart(2, '0'),
      calcMes: String(hoy.getMonth() + 1).padStart(2, '0'),
      calcAnio: String(hoy.getFullYear()),
      ufvCalculo: 2.35998
    };
  }

  get estaEditandoActivo(): boolean {
    return this.modoActivo !== 'LECTURA';
  }

  get auxiliaresDelGrupoActivo() {
    const g = this.gruposContables.find((x: any) => x.codigo == this.formActivo.grupoCodigo);
    return g ? g.auxiliares : [];
  }

  get responsablesDeOficinaActiva() {
    const o = this.oficinas.find((x: any) => x.codigo == this.formActivo.oficinaCodigo);
    return o ? o.responsables : [];
  }

  get nombreMesCalculo(): string {
    const meses = ['ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO','JULIO','AGOSTO','SEPTIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'];
    const m = Number(this.formActivo.calcMes) - 1;
    return meses[m] || '';
  }

  guardarAuxiliar(grupo: any, nombreAux: string, codigoEditar?: number): boolean {
    if (!grupo) {
      this.mostrarError('Debe seleccionar un Grupo Contable.');
      return false;
    }
    const nombreLimpio = String(nombreAux || '').trim().toUpperCase();
    if (!nombreLimpio) {
      this.mostrarError('El nombre del auxiliar es obligatorio.');
      return false;
    }

    const duplicado = (grupo.auxiliares || []).some(
      (a: any) => a.nombre.trim().toUpperCase() === nombreLimpio && a.codigo !== codigoEditar
    );
    if (duplicado) {
      this.mostrarError(`Error de duplicidad: El auxiliar "${nombreLimpio}" ya existe en el grupo ${grupo.nombre}.`);
      return false;
    }

    if (codigoEditar) {
      const aux = grupo.auxiliares.find((a: any) => a.codigo === codigoEditar);
      if (aux) aux.nombre = nombreLimpio;
      this.mensaje = `Auxiliar "${nombreLimpio}" actualizado correctamente.`;
    } else {
      const nuevoCodigo = grupo.auxiliares.length > 0
        ? Math.max(...grupo.auxiliares.map((a: any) => Number(a.codigo) || 0)) + 1
        : 1;
      grupo.auxiliares.push({ codigo: nuevoCodigo, nombre: nombreLimpio });
      this.mensaje = `Auxiliar "${nombreLimpio}" creado con código ${nuevoCodigo}.`;
    }

    this.guardarDatos();
    return true;
  }

  eliminarAuxiliarSeguro(grupo: any, codigoAuxiliar: number): void {
    if (!grupo || !codigoAuxiliar) return;
    if (!this.puedeEliminarAuxiliar(grupo.codigo, codigoAuxiliar)) return;

    this.mostrarConfirmacion(
      '¿Está seguro de eliminar este auxiliar?',
      () => {
        grupo.auxiliares = grupo.auxiliares.filter((a: any) => Number(a.codigo) !== Number(codigoAuxiliar));
        this.guardarDatos();
        this.mensaje = 'Auxiliar eliminado correctamente.';
        this.mostrarAviso(this.mensaje, 'Auxiliar Eliminado');
      },
      'Confirmar Eliminación'
    );
  }

  cargarActivoEnFormulario(idx: number): void {
    if (idx < 0 || idx >= this.activos.length) {
      this.activoIdx = -1;
      this.formActivo = this.crearActivoVacio();
      return;
    }
    this.activoIdx = idx;
    this.formActivo = { ...this.activos[idx] };
    this.recalcularActivo();
  }

  onCambioGrupoActivo(): void {
    const g = this.gruposContables.find((x: any) => x.codigo == this.formActivo.grupoCodigo);
    if (g) {
      this.formActivo.vidaAnios = g.vidaUtil;
      this.formActivo.porcDeprecia = g.vidaUtil > 0 ? Number((100 / g.vidaUtil).toFixed(2)) : 0;
      this.formActivo.depreciar = g.deprecia;
      this.formActivo.actualizar = g.actualiza;
      this.formActivo.auxiliarCodigo = g.auxiliares.length > 0 ? g.auxiliares[0].codigo : null;
    }
    this.recalcularActivo();
  }

  onCambioOficinaActivo(): void {
    const lista = this.responsablesDeOficinaActiva;
    if (lista.length > 0) {
      this.formActivo.responsableCodigo = lista[0].codigo;
      this.formActivo.cargo = lista[0].cargo || '';
    } else {
      this.formActivo.responsableCodigo = null;
      this.formActivo.cargo = '';
    }
  }

  onCambioResponsableActivo(): void {
    const r = this.responsablesDeOficinaActiva.find((x: any) => x.codigo == this.formActivo.responsableCodigo);
    this.formActivo.cargo = r ? r.cargo || '' : '';
  }

  establecerFechaHoyActivo(): void {
    const hoy = new Date();
    this.formActivo.calcDia = String(hoy.getDate()).padStart(2, '0');
    this.formActivo.calcMes = String(hoy.getMonth() + 1).padStart(2, '0');
    this.formActivo.calcAnio = String(hoy.getFullYear());
    this.recalcularActivo();
  }

  recalcularActivo(): void {
    const costo = Number(this.formActivo.costoInicial) || 0;
    const depIni = Number(this.formActivo.depAcuInicial) || 0;
    const ufvIni = Number(this.formActivo.ufvIncorporacion) || 1;
    const ufvFin = Number(this.formActivo.ufvCalculo) || ufvIni;

    const factor = this.formActivo.actualizar && ufvIni > 0 ? ufvFin / ufvIni : 1;
    this.formActivo.factorActual = Number(factor.toFixed(6));

    const valorActual = costo * factor;
    this.formActivo.valorActual = Number(valorActual.toFixed(2));

    const fIni = new Date(Number(this.formActivo.incAnio), Number(this.formActivo.incMes) - 1, Number(this.formActivo.incDia));
    const fFin = new Date(Number(this.formActivo.calcAnio), Number(this.formActivo.calcMes) - 1, Number(this.formActivo.calcDia));
    const diffDias = Math.max(0, Math.floor((fFin.getTime() - fIni.getTime()) / (1000 * 60 * 60 * 24)));
    this.formActivo.vidaDias = diffDias;

    let depGestion = 0;
    if (this.formActivo.depreciar && this.formActivo.vidaAnios > 0) {
      depGestion = (valorActual * (this.formActivo.porcDeprecia / 100) * diffDias) / 365;
    }
    this.formActivo.depGestion = Number(depGestion.toFixed(2));

    const depAcu = Math.min(valorActual, depIni * factor + depGestion);
    this.formActivo.depAcumulada = Number(depAcu.toFixed(2));
    this.formActivo.valorNeto = Number(Math.max(0, valorActual - depAcu).toFixed(2));
  }

  // --- BOTONES DERECHA ---
  nuevoOGuardarActivo(): void {
    if (this.modoActivo === 'LECTURA') {
      const sigNum = this.activos.length + 1;
      this.formActivo = this.crearActivoVacio();
      this.formActivo.codigo = `AF-${String(sigNum).padStart(5, '0')}`;
      this.modoActivo = 'NUEVO';
      this.mensaje = 'Complete los datos del nuevo activo fijo y pulse Guardar.';
      return;
    }

    this.recalcularActivo();
    const esNuevo = this.modoActivo === 'NUEVO';
    const ok = this.guardarActivoSeguro(this.formActivo, esNuevo);
    if (!ok) return;

    this.modoActivo = 'LECTURA';
    if (esNuevo) {
      this.cargarActivoEnFormulario(this.activos.length - 1);
    } else {
      this.cargarActivoEnFormulario(this.activoIdx);
    }
  }

  modificarActivo(): void {
    if (this.activoIdx < 0 || !this.activos[this.activoIdx]) {
      this.mostrarError('No hay ningún activo seleccionado para modificar.');
      return;
    }
    if (this.formActivo.estadoRegistro === 'BAJA') {
      this.mostrarError('No se puede modificar un activo que fue dado de BAJA.');
      return;
    }
    this.modoActivo = 'MODIFICAR';
    this.mensaje =
      this.formActivo.estadoRegistro === 'APROBADO'
        ? 'Modo Modificar (APROBADO): solo puede editar datos literales.'
        : 'Modificando activo en estado ELABORADO. Pulse Guardar o Cancel.';
  }

  duplicarActivo(): void {
    if (this.activoIdx < 0 || !this.activos[this.activoIdx]) {
      this.mostrarError('Seleccione un activo para duplicar.');
      return;
    }
    const sigNum = this.activos.length + 1;
    this.nuevoCodigoDuplicar = `AF-${String(sigNum).padStart(5, '0')}`;
    this.mostrarModalDuplicar = true;
  }

  confirmarDuplicarActivo(): void {
    const origen = this.activos[this.activoIdx];
    const ok = this.duplicarActivoSeguro(origen, this.nuevoCodigoDuplicar);
    if (ok) {
      this.mostrarModalDuplicar = false;
      this.cargarActivoEnFormulario(this.activos.length - 1);
    }
  }

  transferirActivo(): void {
    if (this.activoIdx < 0 || !this.activos[this.activoIdx]) {
      this.mostrarError('Seleccione un activo para transferir.');
      return;
    }
    const actual = this.activos[this.activoIdx];
    if (actual.estadoRegistro === 'BAJA') {
      this.mostrarError('No se puede transferir un activo dado de BAJA.');
      return;
    }

    const ofi = (this.oficinas || []).find((o: any) => Number(o.codigo) === Number(actual.oficinaCodigo));
    const listaResp: any[] = (ofi as any)?.responsables || (this as any).responsables || [];
    const resp = listaResp.find((r: any) => Number(r.codigo) === Number(actual.responsableCodigo));
    const uni = ((this as any).unidades || []).find((u: any) => u.codigo === actual.unidadCodigo);

    this.formTransferir = {
      unidadActualTexto: uni ? `${uni.codigo} - ${uni.descripcion}` : (actual.unidadCodigo || 'UNIDAD ACTIVA'),
      oficinaActualTexto: ofi ? ofi.nombre : String(actual.oficinaCodigo || ''),
      responsableActualTexto: resp ? resp.nombre : String(actual.responsableCodigo || ''),
      nuevaUnidad: actual.unidadCodigo || '',
      nuevaOficinaCodigo: null,
      nuevoResponsableCodigo: null,
      nuevoAuxiliarCodigo: actual.auxiliarCodigo || null
    };

    const grupo = (this.gruposContables || []).find((g: any) => Number(g.codigo) === Number(actual.grupoCodigo));
    this.auxiliaresTransferir = (grupo as any)?.auxiliares || [];
    this.responsablesTransferir = [];
    this.mostrarModalTransferir = true;
  }

  onCambioOficinaTransferir(): void {
    const oficina = (this.oficinas || []).find(
      (o: any) => Number(o.codigo) === Number(this.formTransferir.nuevaOficinaCodigo)
    );
    const lista: any[] = (oficina as any)?.responsables || (this as any).responsables?.filter(
      (r: any) => Number(r.oficinaCodigo) === Number(this.formTransferir.nuevaOficinaCodigo)
    ) || [];
    this.responsablesTransferir = lista.filter(
      (r: any) => String(r.estado || 'ACTIVO').toUpperCase() === 'ACTIVO'
    );
    this.formTransferir.nuevoResponsableCodigo = null;
  }

  confirmarTransferirActivo(): void {
    const actual = this.activos[this.activoIdx];
    const ok = this.transferirActivoSeguro(actual, {
      nuevaUnidad: this.formTransferir.nuevaUnidad || undefined,
      nuevaOficinaCodigo: Number(this.formTransferir.nuevaOficinaCodigo),
      nuevoResponsableCodigo: Number(this.formTransferir.nuevoResponsableCodigo),
      nuevoAuxiliarCodigo: this.cambiaUnidadTransferir
        ? Number(this.formTransferir.nuevoAuxiliarCodigo)
        : undefined
    });
    if (ok) {
      this.mostrarModalTransferir = false;
      this.cargarActivoEnFormulario(this.activoIdx);
    }
  }

  cancelarActivo(): void {
    this.modoActivo = 'LECTURA';
    if (this.activoIdx >= 0 && this.activos[this.activoIdx]) {
      this.cargarActivoEnFormulario(this.activoIdx);
    } else {
      this.formActivo = this.crearActivoVacio();
    }
    this.mensaje = 'Operación cancelada.';
  }

  aprobarActivo(): void {
    if (this.activoIdx < 0 || !this.activos[this.activoIdx]) return;
    const actual = this.activos[this.activoIdx];
    this.aprobarActivoSeguro(actual, () => {
      this.cargarActivoEnFormulario(this.activoIdx);
    });
  }

  eliminarActivoActual(): void {
    if (this.activoIdx < 0 || !this.activos[this.activoIdx]) return;
    const actual = this.activos[this.activoIdx];
    this.eliminarActivoSeguro(actual, () => {
      const nuevoIdx = Math.min(this.activoIdx, this.activos.length - 1);
      this.cargarActivoEnFormulario(nuevoIdx);
    });
  }

  // --- NAVEGACIÓN ---
  irPrimeroActivo(): void { if (this.activos.length > 0) this.cargarActivoEnFormulario(0); }
  irAnteriorActivo(): void { if (this.activoIdx > 0) this.cargarActivoEnFormulario(this.activoIdx - 1); }
  irSiguienteActivo(): void { if (this.activoIdx < this.activos.length - 1) this.cargarActivoEnFormulario(this.activoIdx + 1); }
  irUltimoActivo(): void { if (this.activos.length > 0) this.cargarActivoEnFormulario(this.activos.length - 1); }

  // --- MODAL BUSCAR ---
  obtenerNombreGrupo(activo: any): string {
    if (activo.grupoNombre || activo.codcont) return String(activo.grupoNombre || activo.codcont);
    const g = this.gruposContables?.find((x: any) => String(x.codigo) === String(activo.grupoCodigo));
    return g ? g.nombre : String(activo.grupoCodigo ?? '');
  }

  obtenerNombreAuxiliar(activo: any): string {
    if (activo.auxiliarNombre || activo.auxiliar) return String(activo.auxiliarNombre || activo.auxiliar);
    const listaAux = [
      ...((this as any).auxiliares || []),
      ...(this.gruposContables || []).flatMap((g: any) => g.auxiliares || [])
    ];
    const aux = listaAux.find((a: any) =>
      String(a.codigo) === String(activo.auxiliarCodigo) &&
      (!a.grupoCodigo || String(a.grupoCodigo) === String(activo.grupoCodigo))
    );
    return aux ? String(aux.nombre) : String(activo.auxiliarCodigo ?? '');
  }

  obtenerNombreOficina(activo: any): string {
    if (activo.oficinaNombre || activo.oficina) return String(activo.oficinaNombre || activo.oficina);
    const o = this.oficinas?.find((x: any) => String(x.codigo) === String(activo.oficinaCodigo));
    return o ? o.nombre : String(activo.oficinaCodigo ?? '');
  }

  obtenerNombreResponsable(activo: any): string {
    if (activo.responsableNombre || activo.responsable) return String(activo.responsableNombre || activo.responsable);
    const listaResp = [
      ...((this as any).responsables || []),
      ...(this.oficinas || []).flatMap((o: any) => o.responsables || [])
    ];
    const r = listaResp.find((x: any) =>
      String(x.codigo) === String(activo.responsableCodigo) &&
      (!x.oficinaCodigo || String(x.oficinaCodigo) === String(activo.oficinaCodigo))
    );
    return r ? String(r.nombre) : String(activo.responsableCodigo ?? '');
  }

  get opcionesGrupoBuscar(): string[] {
    const delCatalogo = (this.gruposContables || []).map((g: any) => String(g.nombre || '').trim());
    const deActivos = this.activos.map(a => this.obtenerNombreGrupo(a).trim());
    return Array.from(new Set([...delCatalogo, ...deActivos].filter(Boolean)));
  }

  get opcionesAuxiliarBuscar(): string[] {
    const listaAux = [
      ...((this as any).auxiliares || []),
      ...(this.gruposContables || []).flatMap((g: any) => g.auxiliares || [])
    ];
    const delCatalogo = listaAux.map((a: any) => String(a.nombre || '').trim());
    const deActivos = this.activos.map(a => this.obtenerNombreAuxiliar(a).trim());
    return Array.from(new Set([...delCatalogo, ...deActivos].filter(Boolean)));
  }

  get opcionesOficinaBuscar(): string[] {
    const delCatalogo = (this.oficinas || []).map((o: any) => String(o.nombre || '').trim());
    const deActivos = this.activos.map(a => this.obtenerNombreOficina(a).trim());
    return Array.from(new Set([...delCatalogo, ...deActivos].filter(Boolean)));
  }

  get opcionesResponsableBuscar(): string[] {
    const listaResp = [
      ...((this as any).responsables || []),
      ...(this.oficinas || []).flatMap((o: any) => o.responsables || [])
    ];
    const delCatalogo = listaResp.map((r: any) => String(r.nombre || '').trim());
    const deActivos = this.activos.map(a => this.obtenerNombreResponsable(a).trim());
    return Array.from(new Set([...delCatalogo, ...deActivos].filter(Boolean)));
  }

  get opcionesCodigoBuscar(): string[] {
    return Array.from(new Set(this.activos.map(a => String(a.codigo || '')).filter(Boolean)));
  }

  get filasVaciasBuscar(): number[] {
    const faltantes = Math.max(0, 8 - this.resultadosBuscar.length);
    return Array(faltantes).fill(0);
  }

  abrirModalBuscar(): void {
    this.posModalBuscar = { x: 0, y: 0 };
    this.limpiarFiltrosBuscar();
    this.mostrarModalBuscar = true;
  }

  cerrarModalBuscar(): void {
    this.mostrarModalBuscar = false;
    this.activoSeleccionadoBuscar = null;
  }

  limpiarFiltrosBuscar(): void {
    this.filtroBuscar = {
      grupo: '',
      auxiliar: '',
      oficina: '',
      responsable: '',
      codigo: '',
      costo: '',
      estado: ''
    };
    this.resultadosBuscar = [...this.activos];
    this.activoSeleccionadoBuscar = this.resultadosBuscar.length > 0 ? this.resultadosBuscar[0] : null;
  }

  ejecutarBuscar(): void {
    const f = this.filtroBuscar;
    this.resultadosBuscar = this.activos.filter(a => {
      const grupoVal = this.obtenerNombreGrupo(a).toLowerCase();
      const auxVal = this.obtenerNombreAuxiliar(a).toLowerCase();
      const ofiVal = this.obtenerNombreOficina(a).toLowerCase();
      const respVal = this.obtenerNombreResponsable(a).toLowerCase();
      const codVal = String(a.codigo || '').toLowerCase();
      const estVal = String(a.estadoRegistro || a.estado || 'ELABORADO').toUpperCase();
      const costoVal = Number(a.costoInicial ?? 0);

      if (f.grupo && grupoVal !== f.grupo.toLowerCase()) return false;
      if (f.auxiliar && auxVal !== f.auxiliar.toLowerCase()) return false;
      if (f.oficina && ofiVal !== f.oficina.toLowerCase()) return false;
      if (f.responsable && respVal !== f.responsable.toLowerCase()) return false;
      if (f.codigo && codVal !== f.codigo.toLowerCase()) return false;
      if (f.estado && estVal !== f.estado.toUpperCase()) return false;
      if (f.costo !== '' && f.costo !== null && Number(f.costo) !== costoVal) return false;

      return true;
    });

    this.activoSeleccionadoBuscar = this.resultadosBuscar.length > 0 ? this.resultadosBuscar[0] : null;
  }

  seleccionarFilaBuscar(activo: any): void {
    this.activoSeleccionadoBuscar = activo;
  }

  aceptarBuscar(): void {
    if (!this.activoSeleccionadoBuscar) {
      this.cerrarModalBuscar();
      return;
    }
    const idx = this.activos.findIndex(a => a.codigo === this.activoSeleccionadoBuscar.codigo);
    if (idx >= 0) {
      this.cargarActivoEnFormulario(idx);
      this.modoActivo = 'LECTURA';
    }
    this.cerrarModalBuscar();
  }

  iniciarArrastreBuscar(event: MouseEvent): void {
    event.preventDefault();
    const startX = event.clientX - this.posModalBuscar.x;
    const startY = event.clientY - this.posModalBuscar.y;

    const onMove = (e: MouseEvent) => {
      this.posModalBuscar = { x: e.clientX - startX, y: e.clientY - startY };
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }

  abrirBuscarActivo(): void {
    this.limpiarBuscarActivo();
    this.mostrarModalBuscarActivo = true;
  }

  limpiarBuscarActivo(): void {
    this.filtroBusqActivo = { grupoCodigo: '', auxiliarCodigo: '', oficinaCodigo: '', responsableCodigo: '', codigo: '', costo: '', estadoRegistro: '' };
    this.ejecutarBuscarActivo();
  }

  ejecutarBuscarActivo(): void {
    const f = this.filtroBusqActivo;
    this.resultadosBusqActivo = this.activos
      .map((activo: any, idx: number) => ({ activo, idx }))
      .filter(({ activo }) => {
        if (f.grupoCodigo && String(activo.grupoCodigo) !== String(f.grupoCodigo)) return false;
        if (f.oficinaCodigo && String(activo.oficinaCodigo) !== String(f.oficinaCodigo)) return false;
        if (f.codigo && !String(activo.codigo).toLowerCase().includes(f.codigo.toLowerCase())) return false;
        if (f.costo && Number(activo.costoInicial) !== Number(f.costo)) return false;
        if (f.estadoRegistro && activo.estadoRegistro !== f.estadoRegistro) return false;
        return true;
      });
    this.busqSeleccionadoIdx = this.resultadosBusqActivo.length > 0 ? 0 : -1;
  }

  aceptarBuscarActivo(): void {
    if (this.busqSeleccionadoIdx >= 0 && this.resultadosBusqActivo[this.busqSeleccionadoIdx]) {
      this.cargarActivoEnFormulario(this.resultadosBusqActivo[this.busqSeleccionadoIdx].idx);
    }
    this.mostrarModalBuscarActivo = false;
  }

  // ===== MODAL BUSCAR ACTIVO (SELECCION DE CRITERIO) =====
  mostrarModalBuscar = false;
  posModalBuscar = { x: 0, y: 0 };

  filtroBuscar = {
    grupo: '',
    auxiliar: '',
    oficina: '',
    responsable: '',
    codigo: '',
    costo: '',
    estado: ''
  };

  resultadosBuscar: any[] = [];
  activoSeleccionadoBuscar: any = null;
 
// 2. GRUPOS Y AUXILIARES (Catálogo oficial vSIAF - D.S. 24051)
  gruposContables: {
    codigo: number;
    nombre: string;
    vidaUtil: number;
    observaciones: string;
    deprecia: boolean;
    actualiza: boolean;
    auxiliares: { codigo: number; nombre: string }[];
  }[] = [
    { codigo: 1, nombre: 'EDIFICACIONES', vidaUtil: 40, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 2, nombre: 'MUEBLES Y ENSERES DE OFICINA', vidaUtil: 10, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 3, nombre: 'MAQUINARIA EN GENERAL', vidaUtil: 8, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 4, nombre: 'EQUIPO MEDICO Y DE LABORATORIO', vidaUtil: 8, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 5, nombre: 'EQUIPO DE COMUNICACIONES', vidaUtil: 8, observaciones: '', deprecia: true, actualiza: true, auxiliares: [{ codigo: 1, nombre: 'TELEFONO FIJO' }] },
    { codigo: 6, nombre: 'EQUIPO EDUCACIONAL Y RECREATIVO', vidaUtil: 8, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 7, nombre: 'BARCOS Y LANCHAS EN GENERAL', vidaUtil: 10, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 8, nombre: 'VEHICULOS AUTOMOTORES', vidaUtil: 5, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 9, nombre: 'AVIONES', vidaUtil: 5, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 10, nombre: 'MAQUINARIA PARA LA CONSTRUCCION', vidaUtil: 5, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 11, nombre: 'MAQUINARIA AGRICOLA', vidaUtil: 4, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 12, nombre: 'ANIMALES DE TRABAJO', vidaUtil: 4, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 13, nombre: 'HERRAMIENTAS EN GENERAL', vidaUtil: 4, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 14, nombre: 'REPRODUCTORES Y HEMBRAS DE PEDIGREE', vidaUtil: 8, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 15, nombre: 'EQUIPOS DE COMPUTACION', vidaUtil: 4, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 16, nombre: 'CANALES DE REGADIO Y POZOS', vidaUtil: 20, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 17, nombre: 'ESTANQUES, BAÑADEROS Y ABREVADEROS', vidaUtil: 10, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 18, nombre: 'ALAMBRADOS, TRANQUERAS Y VALLAS', vidaUtil: 10, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 19, nombre: 'VIVIENDAS PARA EL PERSONAL', vidaUtil: 20, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 20, nombre: 'MUEBLES Y ENSERES EN VIVIENDAS DE PERSONAL', vidaUtil: 10, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 21, nombre: 'TINGLADOS Y COBERTIZOS DE MADERA', vidaUtil: 5, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 22, nombre: 'TINGLADOS Y COBERTIZOS DE METAL', vidaUtil: 10, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 23, nombre: 'INSTALACION DE ELECTRIFICACION Y TELEFONIA RURAL', vidaUtil: 10, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 24, nombre: 'CAMINOS INTERIORES', vidaUtil: 10, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 25, nombre: 'CAÑA DE AZUCAR', vidaUtil: 5, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 26, nombre: 'VIDES', vidaUtil: 8, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 27, nombre: 'FRUTALES', vidaUtil: 10, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 28, nombre: 'LINEAS DE RECOLECCION DE LA INDUSTRIA PETROLERA', vidaUtil: 5, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 29, nombre: 'POZOS PETROLEROS', vidaUtil: 5, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 30, nombre: 'EQUIPOS DE CAMPO DE LA INDUSTRIA PETROLERA', vidaUtil: 8, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 31, nombre: 'PLANTA DE PROCESAMIENTO DE LA INDUSTRIA PETROLERA', vidaUtil: 8, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 32, nombre: 'DUCTOS DE LA INDUSTRIA PETROLERA', vidaUtil: 10, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 33, nombre: 'TERRENOS', vidaUtil: 0, observaciones: 'No se deprecia', deprecia: false, actualiza: true, auxiliares: [] },
    { codigo: 34, nombre: 'OTROS ACTIVOS FIJOS', vidaUtil: 8, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 35, nombre: 'ACTIVOS INTANGIBLES', vidaUtil: 5, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 36, nombre: 'EQUIPO E INSTALACIONES', vidaUtil: 8, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 37, nombre: 'OTRAS PLANTACIONES', vidaUtil: 5, observaciones: '', deprecia: true, actualiza: true, auxiliares: [] },
    { codigo: 38, nombre: 'ACTIVOS MUSEOLOGICOS Y CULTURALES', vidaUtil: 0, observaciones: 'No se deprecia', deprecia: false, actualiza: true, auxiliares: [] }
  ];

  grupoSeleccionado = this.gruposContables[0];
  auxSeleccionadoIdx = -1;
  modoEdicionAux: 'NINGUNO' | 'NUEVO' | 'MODIFICAR' = 'NINGUNO';
  auxBackup: { codigo: number; nombre: string } | null = null;

  get estaEditandoAux(): boolean {
    return this.modoEdicionAux !== 'NINGUNO';
  }

  cambiarGrupoContable(): void {
    this.auxSeleccionadoIdx = this.grupoSeleccionado?.auxiliares.length > 0 ? 0 : -1;
    this.modoEdicionAux = 'NINGUNO';
    this.mensaje = '';
  }

  seleccionarAuxiliar(idx: number): void {
    if (this.estaEditandoAux) return;
    this.auxSeleccionadoIdx = idx;
  }

  nuevoAuxiliarModo(): void {
    if (!this.grupoSeleccionado) return;
    const lista = this.grupoSeleccionado.auxiliares;
    const codigosValidos = lista.map((a) => Number(a.codigo)).filter((n) => !isNaN(n) && n > 0);
    const sigCod = codigosValidos.length > 0 ? Math.max(...codigosValidos) + 1 : 1;
    lista.push({ codigo: sigCod, nombre: '' });
    this.auxSeleccionadoIdx = lista.length - 1;
    this.modoEdicionAux = 'NUEVO';
    this.mensaje = 'Escriba el nombre del auxiliar y pulse Guardar.';
  }

  modificarAuxiliarModo(): void {
    if (this.auxSeleccionadoIdx < 0 || !this.grupoSeleccionado.auxiliares[this.auxSeleccionadoIdx]) {
      this.mensaje = 'Seleccione un auxiliar de la tabla para modificar.';
      return;
    }
    this.auxBackup = { ...this.grupoSeleccionado.auxiliares[this.auxSeleccionadoIdx] };
    this.modoEdicionAux = 'MODIFICAR';
  }

  guardarAuxiliarModo(): void {
  const grupo = this.grupoSeleccionado;
  if (!grupo || this.auxSeleccionadoIdx < 0) return;

  const auxActual = grupo.auxiliares[this.auxSeleccionadoIdx];
  if (!auxActual) return;

  const nombreLimpio = String(auxActual.nombre || '').trim().toUpperCase();
  if (!nombreLimpio) {
    alert('El nombre del auxiliar es obligatorio.');
    return;
  }

  // Evita duplicados dentro del mismo grupo (anti-409)
  const duplicado = grupo.auxiliares.some(
    (a: any, idx: number) =>
      idx !== this.auxSeleccionadoIdx &&
      String(a.nombre || '').trim().toUpperCase() === nombreLimpio
  );
  if (duplicado) {
    alert(`Error de duplicidad: El auxiliar "${nombreLimpio}" ya existe en ${grupo.nombre}.`);
    return;
  }

  // Corrige el código si venía como NaN
  if (isNaN(Number(auxActual.codigo)) || Number(auxActual.codigo) <= 0) {
    const codigosValidos = grupo.auxiliares
      .map((a: any) => Number(a.codigo))
      .filter((n: number) => !isNaN(n) && n > 0);
    auxActual.codigo = codigosValidos.length > 0 ? Math.max(...codigosValidos) + 1 : 1;
  }

  auxActual.nombre = nombreLimpio;
  this.guardarDatos();
  this.mensaje = `Auxiliar "${nombreLimpio}" guardado correctamente.`;

  // Salir del modo edición (copia aquí la misma línea que usa tu deshacerAuxiliarModo() para cerrar la edición)
  this.deshacerAuxiliarModo();
}

eliminarAuxiliarModo(): void {
  const grupo = this.grupoSeleccionado;
  if (!grupo || this.auxSeleccionadoIdx < 0) return;

  const aux = grupo.auxiliares[this.auxSeleccionadoIdx];
  if (!aux) return;

  // Regla Manual vSIAF 2.0 (pág. 23): prohibido eliminar si tiene activos relacionados
  if (!this.puedeEliminarAuxiliar(grupo.codigo, aux.codigo)) return;

  if (!confirm(`¿Está seguro de eliminar el auxiliar "${aux.nombre}"?`)) return;

  grupo.auxiliares.splice(this.auxSeleccionadoIdx, 1);
  this.auxSeleccionadoIdx = -1;
  this.guardarDatos();
  this.mensaje = `Auxiliar "${aux.nombre}" eliminado correctamente.`;
}

  deshacerAuxiliarModo(): void {
    if (this.modoEdicionAux === 'NUEVO') {
      this.grupoSeleccionado.auxiliares.pop();
      this.auxSeleccionadoIdx = this.grupoSeleccionado.auxiliares.length - 1;
    } else if (this.modoEdicionAux === 'MODIFICAR' && this.auxBackup && this.auxSeleccionadoIdx >= 0) {
      this.grupoSeleccionado.auxiliares[this.auxSeleccionadoIdx] = this.auxBackup;
    }
    this.modoEdicionAux = 'NINGUNO';
    this.auxBackup = null;
    this.mensaje = 'Cambios deshechos.';
  }

  eliminarAuxiliarSeleccionado(): void {
    if (this.auxSeleccionadoIdx < 0 || !this.grupoSeleccionado.auxiliares[this.auxSeleccionadoIdx]) {
      this.mensaje = 'Seleccione un auxiliar de la tabla para eliminar.';
      return;
    }
    const ok = confirm('¿Desea borrar este registro?');
    if (!ok) return;

    this.grupoSeleccionado.auxiliares.splice(this.auxSeleccionadoIdx, 1);
    this.auxSeleccionadoIdx = this.grupoSeleccionado.auxiliares.length > 0 ? 0 : -1;
    this.guardarDatos();
    this.mensaje = 'Auxiliar eliminado.';
  }

// 3. OFICINAS Y RESPONSABLES
  oficinas: any[] = [
    {
      codigo: 1,
      nombre: 'Director del Instituto',
      observacion: 'Abogado',
      estado: 'ACTIVO' as 'ACTIVO' | 'INACTIVO',
      responsables: [
        { codigo: 1, nombre: 'EDUARDO PEREZ', cargo: 'DIRECTOR DEL TBS', ci: '10347654', expedido: 'PTS', estado: 'INACTIVO' as 'ACTIVO' | 'INACTIVO' }
      ]
    }
  ];
  oficinaActiva: any = this.oficinas[0];
  expedidos = ['CHQ', 'LPZ', 'CBB', 'ORU', 'PTS', 'TJA', 'SCZ', 'BEN', 'PND'];

  // Estados de edición (Oficina vs Responsable)
  modoEdicion: 'NINGUNO' | 'OFICINA_NUEVA' | 'OFICINA_EDIT' | 'RESP_NUEVO' | 'RESP_EDIT' = 'NINGUNO';
  formOficina = { codigo: 0, nombre: '', observacion: '', estado: 'INACTIVO' as 'ACTIVO' | 'INACTIVO' };
  respSeleccionadoIdx = 0;
  respBackup: any = null;

  get responsables() {
    return this.oficinaActiva?.responsables ?? [];
  }

  get respSeleccionado() {
    return this.responsables[this.respSeleccionadoIdx] || null;
  }

  get estaEditando(): boolean {
    return this.modoEdicion !== 'NINGUNO';
  }

  // --- MÉTODOS DE OFICINA ---
  cambiarOficina(): void {
    this.respSeleccionadoIdx = this.responsables.length > 0 ? 0 : -1;
    this.mensaje = '';
  }

  nuevaOficinaModo(): void {
    const sigCod = this.oficinas.length > 0 ? Math.max(...this.oficinas.map((o) => o.codigo)) + 1 : 1;
    this.formOficina = { codigo: sigCod, nombre: '', observacion: '', estado: 'INACTIVO' };
    this.modoEdicion = 'OFICINA_NUEVA';
    this.mensaje = 'Ingrese el nombre de la nueva oficina y pulse Guardar.';
  }

  modificarOficinaModo(): void {
    if (!this.oficinaActiva) return;
    this.formOficina = {
      codigo: this.oficinaActiva.codigo,
      nombre: this.oficinaActiva.nombre,
      observacion: this.oficinaActiva.observacion || '',
      estado: this.oficinaActiva.estado
    };
    this.modoEdicion = 'OFICINA_EDIT';
  }

  cambiarEstadoOficina(nuevoEstado: 'ACTIVO' | 'INACTIVO'): void {
    if (!this.oficinaActiva) return;
    this.oficinaActiva.estado = nuevoEstado;
    this.guardarDatos();
    this.mensaje = `Oficina marcada como ${nuevoEstado}.`;
  }

  // --- MÉTODOS DE RESPONSABLE (EDICIÓN EN LÍNEA) ---
  seleccionarResponsable(idx: number): void {
    if (this.estaEditando) return;
    this.respSeleccionadoIdx = idx;
  }

  nuevoResponsableModo(): void {
    if (!this.oficinaActiva) return;
    const lista = this.oficinaActiva.responsables;
    const sigCod = lista.length > 0 ? Math.max(...lista.map((r: any) => r.codigo)) + 1 : 1;
    lista.push({
      codigo: sigCod,
      nombre: '',
      cargo: '',
      ci: '',
      expedido: 'PTS',
      estado: 'INACTIVO'
    });
    this.respSeleccionadoIdx = lista.length - 1;
    this.modoEdicion = 'RESP_NUEVO';
    this.mensaje = 'Complete los datos del responsable en la fila y pulse Guardar.';
  }

  modificarResponsableModo(): void {
    if (!this.respSeleccionado) return;
    this.respBackup = { ...this.respSeleccionado };
    this.modoEdicion = 'RESP_EDIT';
  }

  cambiarEstadoResponsable(nuevoEstado: 'ACTIVO' | 'INACTIVO'): void {
    if (!this.respSeleccionado) return;
    this.respSeleccionado.estado = nuevoEstado;
    this.guardarDatos();
    this.mensaje = `Responsable marcado como ${nuevoEstado}.`;
  }

  // --- GUARDAR Y DESHACER (COMPARTIDOS COMO EN vSIAF) ---
  
  guardarOficinaOResp(): void {
    if (this.modoEdicion === 'OFICINA_NUEVA') {
      const nombreLimpio = String(this.formOficina.nombre || '').trim().toUpperCase();
    const existeOficina = this.oficinas.some(
      (o: any) => String(o.nombre || '').trim().toUpperCase() === nombreLimpio
    );
    if (existeOficina) {
      alert(`Error de duplicidad (409): Ya existe una oficina llamada "${nombreLimpio}".`);
      return;
    }

      if (!this.formOficina.nombre.trim()) {
        alert('Debe ingresar el nombre de la oficina.');
        return;
      }
      const creada = {
        codigo: this.formOficina.codigo,
        nombre: this.formOficina.nombre.trim(),
        observacion: this.formOficina.observacion.trim(),
        estado: 'INACTIVO' as 'ACTIVO' | 'INACTIVO',
        responsables: []
      };
      this.oficinas.push(creada);
      this.oficinaActiva = creada;
      this.respSeleccionadoIdx = -1;
      this.mensaje = `Oficina "${creada.nombre}" guardada en estado INACTIVO.`;
    } else if (this.modoEdicion === 'OFICINA_EDIT') {
      if (!this.formOficina.nombre.trim()) {
        alert('El nombre de la oficina no puede estar vacío.');
        return;
      }
      this.oficinaActiva.nombre = this.formOficina.nombre.trim();
      this.oficinaActiva.observacion = this.formOficina.observacion.trim();
      this.mensaje = 'Oficina modificada correctamente.';
    } else if (this.modoEdicion === 'RESP_NUEVO' || this.modoEdicion === 'RESP_EDIT') {
      const r = this.respSeleccionado;
      if (!r || !r.nombre.trim() || !r.ci.trim()) {
        alert('Responsable y C.I. son obligatorios.');
        return;
      }
      r.nombre = r.nombre.trim().toUpperCase();
      r.cargo = (r.cargo || '').trim().toUpperCase();
      this.mensaje = 'Responsable guardado correctamente.';
    }

    this.modoEdicion = 'NINGUNO';
    this.respBackup = null;
    this.guardarDatos();
  }

  deshacerOficinaOResp(): void {
    if (this.modoEdicion === 'RESP_NUEVO') {
      this.oficinaActiva.responsables.pop();
      this.respSeleccionadoIdx = this.oficinaActiva.responsables.length - 1;
    } else if (this.modoEdicion === 'RESP_EDIT' && this.respBackup && this.respSeleccionadoIdx >= 0) {
      this.oficinaActiva.responsables[this.respSeleccionadoIdx] = this.respBackup;
    }
    this.modoEdicion = 'NINGUNO';
    this.respBackup = null;
    this.mensaje = 'Cambios deshechos.';
  }
 // 4. GENERAR REPORTES (REPORTES A MEDIDA)
  filtroRep = {
    entidadCodigo: '16',
    entidadNombre: 'Ministerio de Educación',
    unidadCodigo: '',
    grupoCodigo: 0,
    auxiliarCodigo: 0,
    activoCodigo: '',
    oficinaCodigo: 0,
    responsableCodigo: 0,
    anioInicio: 2026,
    anioFin: 2026,
    calcDia: String(new Date().getDate()).padStart(2, '0'),
    calcMes: String(new Date().getMonth() + 1).padStart(2, '0'),
    calcAnio: String(new Date().getFullYear()),
    ufv: 2.35998
  };

  mostrarModalReportes = false;
  mostrarVistaPreliminar = false;
  soloIncorporacionesEspeciales = false;
  destinoReporte: 'PANTALLA' | 'EXCEL' | 'IMPRESORA' = 'PANTALLA';

  catalogoReportes = [
    { id: 'rep1', nombre: 'Inventario ordenado por Código de Activo' },
    { id: 'rep2', nombre: 'Inventario ordenado por Grupo Contable' },
    { id: 'rep3', nombre: 'Inventario ordenado por Grupo y Auxiliar Contable' },
    { id: 'rep4', nombre: 'Inventario ordenado por Oficina' },
    { id: 'rep5', nombre: 'Inventario ordenado por Oficina y Responsable' },
    { id: 'rep6', nombre: 'Resumen de Activos Fijos por Grupo' },
    { id: 'rep7', nombre: 'Detalle de Responsables por Oficina' },
    { id: 'rep8', nombre: 'Reporte de Transferencia de Activos' }
  ];
  reporteSeleccionadoId = 'rep1';
  datosReporteGenerado: any[] = [];

  get auxiliaresFiltroRep() {
    const g = this.gruposContables.find((x: any) => x.codigo == this.filtroRep.grupoCodigo);
    return g ? g.auxiliares : [];
  }

  get responsablesFiltroRep() {
    const o = this.oficinas.find((x: any) => x.codigo == this.filtroRep.oficinaCodigo);
    return o ? o.responsables : [];
  }

  get nombreMesReporte(): string {
    const meses = ['ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO','JULIO','AGOSTO','SEPTIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'];
    return meses[Number(this.filtroRep.calcMes) - 1] || '';
  }

  get tituloReporteActual(): string {
    const r = this.catalogoReportes.find((x) => x.id === this.reporteSeleccionadoId);
    return r ? r.nombre.toUpperCase() : 'REPORTE DE ACTIVOS FIJOS';
  }

  establecerHoyReporte(): void {
    const hoy = new Date();
    this.filtroRep.calcDia = String(hoy.getDate()).padStart(2, '0');
    this.filtroRep.calcMes = String(hoy.getMonth() + 1).padStart(2, '0');
    this.filtroRep.calcAnio = String(hoy.getFullYear());
  }

  limpiarFiltroAniosRep(): void {
    this.filtroRep.anioInicio = 2000;
    this.filtroRep.anioFin = 2099;
  }

  abrirModalReportes(): void {
    this.mostrarModalReportes = true;
  }

  private filtrarActivosParaReporte(): any[] {
    let lista = this.activos.filter((a: any) => {
      if (this.filtroRep.grupoCodigo && Number(a.grupoCodigo) !== Number(this.filtroRep.grupoCodigo)) return false;
      if (this.filtroRep.auxiliarCodigo && Number(a.auxiliarCodigo) !== Number(this.filtroRep.auxiliarCodigo)) return false;
      if (this.filtroRep.activoCodigo && a.codigo !== this.filtroRep.activoCodigo) return false;
      if (this.filtroRep.oficinaCodigo && Number(a.oficinaCodigo) !== Number(this.filtroRep.oficinaCodigo)) return false;
      if (this.filtroRep.responsableCodigo && Number(a.responsableCodigo) !== Number(this.filtroRep.responsableCodigo)) return false;
      const anioInc = Number(a.incAnio) || 2026;
      if (anioInc < Number(this.filtroRep.anioInicio) || anioInc > Number(this.filtroRep.anioFin)) return false;
      return true;
    });

    // Orden según el reporte elegido
    lista = [...lista];
    if (this.reporteSeleccionadoId === 'rep1') {
      lista.sort((a: any, b: any) => String(a.codigo).localeCompare(String(b.codigo)));
    } else if (this.reporteSeleccionadoId === 'rep2' || this.reporteSeleccionadoId === 'rep3') {
      lista.sort((a: any, b: any) => (Number(a.grupoCodigo) || 0) - (Number(b.grupoCodigo) || 0));
    } else if (this.reporteSeleccionadoId === 'rep4' || this.reporteSeleccionadoId === 'rep5') {
      lista.sort((a: any, b: any) => (Number(a.oficinaCodigo) || 0) - (Number(b.oficinaCodigo) || 0));
    }
    return lista;
  }

  ejecutarReporte(): void {
    this.datosReporteGenerado = this.filtrarActivosParaReporte();
    this.mostrarModalReportes = false;

    if (this.destinoReporte === 'EXCEL') {
      const encabezados = ['CODIGO','DESCRIPCION','COSTO_INICIAL','VALOR_ACTUAL','DEP_GESTION','DEP_ACUMULADA','VALOR_NETO','GRUPO','OFICINA','ESTADO'];
      const filas = this.datosReporteGenerado.map((a: any) => [
        a.codigo, `"${(a.descripcion || '').replace(/"/g, '""')}"`,
        a.costoInicial, a.valorActual, a.depGestion, a.depAcumulada, a.valorNeto,
        a.grupoCodigo || '', a.oficinaCodigo || '', a.estadoRegistro || ''
      ].join(';'));
      const csv = '\uFEFF' + [encabezados.join(';'), ...filas].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${this.reporteSeleccionadoId}_${this.filtroRep.calcAnio}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      this.mensaje = `Reporte "${this.reporteSeleccionadoId}" exportado para Excel.`;
      return;
    }

    this.mostrarVistaPreliminar = true;
    if (this.destinoReporte === 'IMPRESORA') {
      setTimeout(() => window.print(), 250);
    }
  }

  imprimirVistaPreliminar(): void {
    window.print();
  }

  // 5. ADMINISTRADORES (ADMINISTRACIÓN DE RECURSOS)
  gestionActiva = '2026';
  gestionesDisponibles: string[] = ['2026'];
  gestionSeleccionadaLista = '2026';

  // Modales de Administración de Recursos
  mostrarModalImportExport = false;
  modoImportExport: 'IMPORTAR' | 'EXPORTAR' = 'IMPORTAR';
  archivoImportarNombre = '';
  archivoImportarContenido: any = null;

  mostrarModalSeguridad = false;
  usuariosSeguridad: any[] = [
    { usuario: 'admin', password: '******', nombreCompleto: 'administrador', descripcion: 'Administrador principal', tipo: 'Administrador' }
  ];
  usuarioSegIdx = 0;
  modoSeguridad: 'LECTURA' | 'NUEVO' | 'EDITAR' = 'LECTURA';
  formUsuarioSeg: any = { usuario: '', password: '', nombreCompleto: '', descripcion: '', tipo: 'Operador' };

  mostrarModalReindexar = false;
  mostrarModalMigrador = false;

  // --- CIERRE / CAMBIO DE GESTIÓN ---
  cerrarGestion(): void {
    if (!confirm('¿Es usted el único usuario del sistema?')) return;
    const siguiente = String(Number(this.gestionActiva) + 1);
    if (!confirm(`¿Desea cerrar la gestión ${this.gestionActiva} y aperturar la gestión ${siguiente}?`)) return;

    if (!this.gestionesDisponibles.includes(siguiente)) {
      this.gestionesDisponibles.push(siguiente);
    }
    this.gestionActiva = siguiente;
    this.gestionSeleccionadaLista = siguiente;
    localStorage.setItem('vsiaf_gestion_activa', this.gestionActiva);
    this.guardarDatos();
    this.mensaje = `Gestión cerrada. Gestión activa actual: ${this.gestionActiva}.`;
  }

  cambiarGestion(): void {
    if (!confirm('¿Es usted el único usuario del sistema?')) return;
    if (!this.gestionSeleccionadaLista) return;
    this.gestionActiva = this.gestionSeleccionadaLista;
    localStorage.setItem('vsiaf_gestion_activa', this.gestionActiva);
    this.mensaje = `Gestión cambiada a: ${this.gestionActiva}.`;
  }

  // --- IMPORTAR / EXPORTAR ---
  abrirImportarExportar(): void {
    this.modoImportExport = 'IMPORTAR';
    this.archivoImportarNombre = '';
    this.archivoImportarContenido = null;
    this.mostrarModalImportExport = true;
  }

  onSeleccionarArchivoImport(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.archivoImportarNombre = file.name;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        this.archivoImportarContenido = JSON.parse(String(reader.result));
      } catch {
        alert('El archivo seleccionado no es un respaldo JSON válido.');
        this.archivoImportarContenido = null;
      }
    };
    reader.readAsText(file);
  }

  ejecutarImportExport(): void {
    if (this.modoImportExport === 'EXPORTAR') {
      const payload = {
        gestion: this.gestionActiva,
        unidades: this.unidades,
        oficinas: this.oficinas,
        gruposContables: this.gruposContables,
        activos: this.activos,
        usuariosSeguridad: this.usuariosSeguridad
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vsiaf_backup_${this.gestionActiva}.json`;
      a.click();
      URL.revokeObjectURL(url);
      this.mensaje = 'Archivo exportado correctamente.';
      this.mostrarModalImportExport = false;
      return;
    }

    if (!this.archivoImportarContenido) {
      alert('No se encontró archivo válido para importar.');
      return;
    }
    const d = this.archivoImportarContenido;
    if (Array.isArray(d.unidades)) this.unidades = d.unidades;
    if (Array.isArray(d.oficinas)) this.oficinas = d.oficinas;
    if (Array.isArray(d.gruposContables)) this.gruposContables = d.gruposContables;
    if (Array.isArray(d.activos)) this.activos = d.activos;
    if (Array.isArray(d.usuariosSeguridad)) this.usuariosSeguridad = d.usuariosSeguridad;
    this.guardarDatos();
    this.mensaje = `Respaldo "${this.archivoImportarNombre}" importado correctamente.`;
    this.mostrarModalImportExport = false;
  }

  // --- ÍNDICES UFV ---
  irAIndicesUfv(): void {
    this.router.navigateByUrl('/indices-ufv');
  }

  // --- SEGURIDAD (USUARIOS) ---
  abrirSeguridad(): void {
    this.modoSeguridad = 'LECTURA';
    this.cargarUsuarioSeg(0);
    this.mostrarModalSeguridad = true;
  }

  cargarUsuarioSeg(idx: number): void {
    if (idx < 0 || idx >= this.usuariosSeguridad.length) return;
    this.usuarioSegIdx = idx;
    this.formUsuarioSeg = { ...this.usuariosSeguridad[idx] };
  }

  nuevoUsuarioSeg(): void {
    this.modoSeguridad = 'NUEVO';
    this.formUsuarioSeg = { usuario: '', password: '', nombreCompleto: '', descripcion: '', tipo: 'Operador' };
  }

  editarUsuarioSeg(): void {
    if (this.usuarioSegIdx < 0) return;
    this.modoSeguridad = 'EDITAR';
  }

  guardarUsuarioSeg(): void {
    if (!this.formUsuarioSeg.usuario.trim() || !this.formUsuarioSeg.password.trim()) {
      alert('Usuario y Contraseña asignada son obligatorios.');
      return;
    }
    if (this.modoSeguridad === 'NUEVO') {
      this.usuariosSeguridad.push({ ...this.formUsuarioSeg });
      this.usuarioSegIdx = this.usuariosSeguridad.length - 1;
    } else if (this.modoSeguridad === 'EDITAR') {
      this.usuariosSeguridad[this.usuarioSegIdx] = { ...this.formUsuarioSeg };
    }
    this.modoSeguridad = 'LECTURA';
    this.guardarDatos();
    this.mensaje = `Usuario "${this.formUsuarioSeg.usuario}" guardado.`;
  }

  deshacerUsuarioSeg(): void {
    this.modoSeguridad = 'LECTURA';
    this.cargarUsuarioSeg(this.usuarioSegIdx);
  }

  // --- RE-INDEXAR ---
  abrirReindexar(): void {
    if (!confirm('¿Es usted el único usuario del sistema?')) return;
    this.mostrarModalReindexar = true;
  }

  ejecutarReindexar(): void {
    this.guardarDatos();
    this.mostrarModalReindexar = false;
    this.mensaje = 'Re-indexación de bases de datos completada correctamente.';
  }

  // --- MIGRADOR ---
  abrirMigrador(): void {
    if (!confirm('¿Es usted el único usuario del sistema?')) return;
    this.mostrarModalMigrador = true;
  }

  ejecutarMigrador(): void {
    this.guardarDatos();
    this.mostrarModalMigrador = false;
    this.mensaje = 'Migración de datos SIAF v6.0.2 completada.';
  }
 // 6. RESPALDOS BD (ADMINISTRACIÓN DE BACKUPS)
  accesoRespaldosConfirmado = false;
  backups: any[] = [
    {
      archivo: 'BDBACKUP04122026.ZIP',
      fecha: '04/12/2026',
      hora: '04:47:37',
      usuario: 'admin',
      descripcion: 'Respaldo inicial del sistema',
      datos: null
    }
  ];
  backupSeleccionadoIdx = 0;
  destinoBackup = 'C:\\vsiaf\\backups\\';
  descripcionBackupNueva = '';

  confirmarAccesoRespaldos(aceptar: boolean): void {
    if (!aceptar) {
      this.salirModulo();
      return;
    }
    this.accesoRespaldosConfirmado = true;
  }

  get backupActual(): any {
    if (this.backupSeleccionadoIdx < 0 || this.backupSeleccionadoIdx >= this.backups.length) {
      return null;
    }
    return this.backups[this.backupSeleccionadoIdx];
  }

  seleccionarBackup(idx: number): void {
    this.backupSeleccionadoIdx = idx;
  }

  respaldarBd(): void {
    const ahora = new Date();
    const dd = String(ahora.getDate()).padStart(2, '0');
    const mm = String(ahora.getMonth() + 1).padStart(2, '0');
    const yyyy = ahora.getFullYear();
    const hora = ahora.toTimeString().slice(0, 8);
    const nombreArchivo = `BDBACKUP${dd}${mm}${yyyy}_${ahora.getHours()}${ahora.getMinutes()}.ZIP`;

    const snapshot = {
      gestionActiva: this.gestionActiva,
      gestionesDisponibles: [...this.gestionesDisponibles],
      unidades: JSON.parse(JSON.stringify(this.unidades)),
      oficinas: JSON.parse(JSON.stringify(this.oficinas)),
      gruposContables: JSON.parse(JSON.stringify(this.gruposContables)),
      activos: JSON.parse(JSON.stringify(this.activos)),
      usuariosSeguridad: JSON.parse(JSON.stringify(this.usuariosSeguridad))
    };

    this.backups.unshift({
      archivo: nombreArchivo,
      fecha: `${dd}/${mm}/${yyyy}`,
      hora,
      usuario: 'admin',
      descripcion: this.descripcionBackupNueva.trim() || `Respaldo generado el ${dd}/${mm}/${yyyy}`,
      datos: snapshot
    });

    this.backupSeleccionadoIdx = 0;
    this.descripcionBackupNueva = '';
    this.guardarDatos();
    this.mensaje = `Respaldo "${nombreArchivo}" creado correctamente.`;
  }

  restaurarBackup(): void {
    const bk = this.backupActual;
    if (!bk) {
      alert('Seleccione un archivo de respaldo de la lista.');
      return;
    }
    if (!confirm(`¿Desea RESTAURAR el respaldo "${bk.archivo}"? Se reemplazarán los datos actuales.`)) return;

    if (bk.datos) {
      if (bk.datos.gestionActiva) this.gestionActiva = bk.datos.gestionActiva;
      if (Array.isArray(bk.datos.gestionesDisponibles)) this.gestionesDisponibles = bk.datos.gestionesDisponibles;
      if (Array.isArray(bk.datos.unidades)) this.unidades = bk.datos.unidades;
      if (Array.isArray(bk.datos.oficinas)) this.oficinas = bk.datos.oficinas;
      if (Array.isArray(bk.datos.gruposContables)) this.gruposContables = bk.datos.gruposContables;
      if (Array.isArray(bk.datos.activos)) this.activos = bk.datos.activos;
      if (Array.isArray(bk.datos.usuariosSeguridad)) this.usuariosSeguridad = bk.datos.usuariosSeguridad;
      this.guardarDatos();
    }
    this.mensaje = `Respaldo "${bk.archivo}" restaurado correctamente.`;
  }

  copiarBackupA(): void {
    const bk = this.backupActual;
    if (!bk) {
      alert('Seleccione un archivo de respaldo para copiar.');
      return;
    }
    const blob = new Blob([JSON.stringify(bk, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = bk.archivo.replace(/\.ZIP$/i, '.json');
    a.click();
    URL.revokeObjectURL(url);
    this.mensaje = `Archivo "${bk.archivo}" copiado (descargado) correctamente.`;
  }

  onCopiarBackupDe(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const ahora = new Date();
        const nuevo = parsed.archivo
          ? parsed
          : {
              archivo: file.name.toUpperCase(),
              fecha: ahora.toLocaleDateString('es-BO'),
              hora: ahora.toTimeString().slice(0, 8),
              usuario: 'admin',
              descripcion: 'Importado desde archivo externo',
              datos: parsed
            };
        this.backups.unshift(nuevo);
        this.backupSeleccionadoIdx = 0;
        this.guardarDatos();
        this.mensaje = `Respaldo "${nuevo.archivo}" agregado a la lista.`;
      } catch {
        alert('El archivo seleccionado no es un respaldo válido.');
      }
      input.value = '';
    };
    reader.readAsText(file);
  }

  borrarBackup(): void {
    const bk = this.backupActual;
    if (!bk) return;
    if (!confirm('¿ESTÁ SEGURO QUE QUIERE ELIMINAR ESTE ARCHIVO BACKUP AHORA?')) return;

    this.backups.splice(this.backupSeleccionadoIdx, 1);
    this.backupSeleccionadoIdx = this.backups.length > 0 ? 0 : -1;
    this.guardarDatos();
    this.mensaje = `Respaldo "${bk.archivo}" eliminado.`;
  }

  // 7. ADMINISTRAR UNIDAD
  unidades: { codigo: string; descripcion: string; ciudad: string; activa: boolean }[] = [
    { codigo: 'SIS', descripcion: 'CARRERA DE INGENIERIA DE SISTEMAS', ciudad: 'POTOSI', activa: true }
  ];
  // Variables de control para el modal y selección de tabla
  unidadSeleccionadaIdx: number = -1;
  mostrarModalUnidad = false;
  modoEdicionUnidad = false;
  formUnidad = { codigo: '', ciudad: '', descripcion: '' };

  // --- MÉTODOS UNIDAD ADMINISTRATIVA ---
 

  editandoUnidadInline = false;
  backupUnidadInline: { codigo: string; ciudad: string; descripcion: string } | null = null;

  seleccionarFilaUnidad(idx: number): void {
    if (this.editandoUnidadInline) return; // Evita cambiar de fila a medio editar
    this.unidadSeleccionadaIdx = idx;
  }

  abrirNuevaUnidad(): void {
    if (this.editandoUnidadInline) return;
    this.modoEdicionUnidad = false;
    this.formUnidad = { codigo: '', ciudad: '', descripcion: '' };
    this.mostrarModalUnidad = true;
  }

  abrirEditarUnidad(): void {
    if (this.editandoUnidadInline) return;
    if (this.unidadSeleccionadaIdx < 0 || !this.unidades[this.unidadSeleccionadaIdx]) {
      this.mensaje = 'Seleccione una unidad de la tabla para editar.';
      return;
    }
    const u = this.unidades[this.unidadSeleccionadaIdx];
    this.backupUnidadInline = {
      codigo: u.codigo,
      ciudad: u.ciudad,
      descripcion: u.descripcion
    };
    this.editandoUnidadInline = true;
    this.mensaje = 'Editando en la tabla. Presione Guardar (o Enter) / Cancelar (o Esc).';
  }

  guardarEdicionUnidadInline(): void {
    if (!this.editandoUnidadInline || this.unidadSeleccionadaIdx < 0) return;

    const u = this.unidades[this.unidadSeleccionadaIdx];
    const codigo = String(u.codigo || '').trim();
    const ciudad = String(u.ciudad || '').trim();
    const descripcion = String(u.descripcion || '').trim();

    if (!codigo || !descripcion) {
      alert('Unidad Administrativa y Descripción son obligatorios.');
      return;
    }

    // Valida duplicado ignorando mayúsculas/minúsculas y la propia fila
    const existeDuplicado = this.unidades.some((x, idx) => {
      if (idx === this.unidadSeleccionadaIdx) return false;
      return (
        String(x.codigo || '').trim().toUpperCase() === codigo.toUpperCase() ||
        String(x.descripcion || '').trim().toUpperCase() === descripcion.toUpperCase()
      );
    });

    if (existeDuplicado) {
      alert(`Ya existe la unidad con el código "${codigo}" o la descripción "${descripcion}".`);
      return;
    }

    u.codigo = codigo;
    u.ciudad = ciudad;
    u.descripcion = descripcion;

    if (u.activa) {
      localStorage.setItem('vsiaf_unidad_activa', `${u.codigo} - ${u.descripcion}`);
      window.dispatchEvent(new Event('vsiaf-unidad-cambiada'));
    }

    this.editandoUnidadInline = false;
    this.backupUnidadInline = null;
    this.guardarDatos();
    this.mensaje = `Unidad ${codigo} modificada correctamente.`;
  }

  cancelarEdicionUnidadInline(): void {
    if (this.unidadSeleccionadaIdx >= 0 && this.backupUnidadInline) {
      const u = this.unidades[this.unidadSeleccionadaIdx];
      u.codigo = this.backupUnidadInline.codigo;
      u.ciudad = this.backupUnidadInline.ciudad;
      u.descripcion = this.backupUnidadInline.descripcion;
    }
    this.editandoUnidadInline = false;
    this.backupUnidadInline = null;
    this.mensaje = 'Edición cancelada.';
  }

  grabarUnidad(): void {
    const codigo = String(this.formUnidad.codigo || '').trim();
    const ciudad = String(this.formUnidad.ciudad || '').trim();
    const descripcion = String(this.formUnidad.descripcion || '').trim();

    if (!codigo || !descripcion) {
      alert('Unidad Administrativa y Descripción son obligatorios.');
      return;
    }

    // Valida duplicado sin importar mayúsculas/minúsculas
    const existeDuplicado = this.unidades.some((x) => {
      return (
        String(x.codigo || '').trim().toUpperCase() === codigo.toUpperCase() ||
        String(x.descripcion || '').trim().toUpperCase() === descripcion.toUpperCase()
      );
    });

    if (existeDuplicado) {
      alert(`Ya existe la unidad con el código "${codigo}" o la descripción "${descripcion}".`);
      return;
    }

    this.unidades.push({ codigo, ciudad, descripcion, activa: false });
    this.unidadSeleccionadaIdx = this.unidades.length - 1;
    this.mensaje = `Unidad ${codigo} registrada correctamente.`;

    this.mostrarModalUnidad = false;
    this.guardarDatos();
  }

  cerrarModalUnidad(): void {
    this.mostrarModalUnidad = false;
  }

  eliminarUnidadSeleccionada(): void {
    if (this.editandoUnidadInline) return;
    if (this.unidadSeleccionadaIdx < 0 || !this.unidades[this.unidadSeleccionadaIdx]) {
      this.mensaje = 'Seleccione una unidad de la tabla para eliminar.';
      return;
    }
    const ok = confirm('¿Está seguro de eliminar esta unidad administrativa?');
    if (!ok) return;

    const eliminada = this.unidades[this.unidadSeleccionadaIdx];
    this.unidades.splice(this.unidadSeleccionadaIdx, 1);
    this.unidadSeleccionadaIdx = -1;

    if (eliminada.activa) {
      localStorage.removeItem('vsiaf_unidad_activa');
      window.dispatchEvent(new Event('vsiaf-unidad-cambiada'));
    }

    this.guardarDatos();
    this.mensaje = `Unidad ${eliminada.codigo} eliminada.`;
  }

  seleccionarUnidadActiva(): void {
    if (this.editandoUnidadInline) return;
    if (this.unidadSeleccionadaIdx < 0 || !this.unidades[this.unidadSeleccionadaIdx]) {
      this.mensaje = 'Haga clic en una fila de la tabla para seleccionarla como unidad activa.';
      return;
    }
    const u = this.unidades[this.unidadSeleccionadaIdx];
    this.unidades.forEach((x) => (x.activa = false));
    u.activa = true;
    localStorage.setItem('vsiaf_unidad_activa', `${u.codigo} - ${u.descripcion}`);
    window.dispatchEvent(new Event('vsiaf-unidad-cambiada'));
    this.guardarDatos();
    this.mensaje = `Unidad activa seleccionada: ${u.codigo} - ${u.descripcion}.`;
  }

  salirModulo(): void {
    if (this.editandoUnidadInline) {
      this.cancelarEdicionUnidadInline();
    }
    this.router.navigateByUrl('/home');
  }
// 7. LOCALIZACIÓN BD (LOCALIZACIÓN DE ARCHIVOS)
  directorioBd = localStorage.getItem('vsiaf_directorio_bd') || 'c:\\vsiaf\\';
  modoRed = 'LOCAL';
  mostrarModalDirectorio = false;
  unidadDisco = 'c:';
  unidadesDisco = ['c:', 'd:', 'e:'];
  carpetasSimuladas = [
    'c:\\vsiaf\\',
    'c:\\vsiaf\\backups\\',
    'c:\\vsiaf\\images\\',
    'c:\\vsiaf\\libs\\',
    'c:\\vsiaf\\snlp\\',
    'c:\\vsiaf\\themes\\',
    'c:\\vsiaf\\uninstall\\'
  ];
  carpetaTemporalSeleccionada = 'c:\\vsiaf\\';
  mostrarModalReinicio = false;

  abrirSelectorDirectorio(): void {
    this.carpetaTemporalSeleccionada = this.directorioBd;
    this.mostrarModalDirectorio = true;
  }

  onCambioUnidadDisco(): void {
    const base = this.unidadDisco.toLowerCase();
    this.carpetasSimuladas = [
      `${base}\\vsiaf\\`,
      `${base}\\vsiaf\\backups\\`,
      `${base}\\vsiaf\\images\\`,
      `${base}\\vsiaf\\libs\\`,
      `${base}\\vsiaf\\snlp\\`,
      `${base}\\vsiaf\\themes\\`,
      `${base}\\vsiaf\\uninstall\\`
    ];
    this.carpetaTemporalSeleccionada = this.carpetasSimuladas[0];
  }

  confirmarDirectorio(): void {
    if (this.carpetaTemporalSeleccionada) {
      this.directorioBd = this.carpetaTemporalSeleccionada;
    }
    this.mostrarModalDirectorio = false;
  }

  grabarLocalizacionBd(): void {
    if (!this.directorioBd.trim()) {
      alert('Debe especificar un directorio válido.');
      return;
    }
    localStorage.setItem('vsiaf_directorio_bd', this.directorioBd.trim());
    this.mostrarModalReinicio = true;
  }

  aceptarReinicioSistema(): void {
    this.mostrarModalReinicio = false;
    window.location.href = '/';
  }
  
cargarActivosDesdeApi(): void {
    this.http.get<any[]>(this.API_ACTIVOS).subscribe({
      next: (data) => {
        if (Array.isArray(data) && data.length > 0) {
          this.activos = data;
          this.cargarActivoEnFormulario(0);
        }
      },
      error: () => {
        // Si el backend está apagado, sigue funcionando con los datos locales
      }
    });
  }

  ngOnInit(): void {
    this.cargarDatos();
    this.cargarActivosDesdeApi();
    this.cargarDatos();
    if (this.backups.length === 0) {
      this.backups = [
        {
          archivo: 'VSIAF2026.ZIP',
          fecha: '27/11/2026',
          hora: '21:15:00',
          usuario: 'admin',
          descripcion: 'Respaldo inicial gestión 2026',
          snapshot: this.crearSnapshotActual()
        }
      ];
    }
this.route.data.subscribe((data) => {
  this.modulo = data['modulo'] || '';
});
   this.cargarActivoEnFormulario(0);
    if (!Array.isArray(this.gruposContables) || this.gruposContables.length < 38) {
  // Conserva los auxiliares que ya creaste y completa los 38 grupos oficiales
  const mapaActual = new Map((this.gruposContables || []).map((g: any) => [Number(g.codigo), g]));
  this.gruposContables = GRUPOS_CONTABLES_VSIAF.map((base) => {
    const existente: any = mapaActual.get(base.codigo);
return existente
  ? { ...base, observaciones: existente.observaciones || '', auxiliares: existente.auxiliares || base.auxiliares }
  : { ...base, observaciones: '', auxiliares: [...base.auxiliares] };  });
  this.guardarDatos();
}
}

  private crearSnapshotActual(): any {
    return JSON.parse(
      JSON.stringify({
        activos: this.activos,
        gruposContables: this.gruposContables,
        oficinas: this.oficinas,
        gestionActual: this.gestionActiva,
        gestionesCerradas: this.gestionesDisponibles,
        usuarios: this.usuariosSeguridad,
        unidades: this.unidades,
        directorioBds: this.directorioBd,
        modoRed: this.modoRed
      })
    );
  }

  private guardarDatos(): void {
    const data = {
      ...this.crearSnapshotActual(),
      backups: this.backups
    };
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
  }

  private cargarDatos(): void {
    const raw = localStorage.getItem(this.STORAGE_KEY);
    if (!raw) return;
    try {
      const data = JSON.parse(raw);
      if (data.activos) this.activos = data.activos;
      if (data.gruposContables) {
        this.gruposContables = data.gruposContables;
        this.grupoSeleccionado = this.gruposContables[1] || this.gruposContables[0];
      }
      if (data.oficinas) {
        this.oficinas = data.oficinas;
        this.oficinaActiva = this.oficinas[0];
      }
      if (data.gestionActual) this.gestionActiva = data.gestionActual;
      if (data.gestionesCerradas) this.gestionesDisponibles = data.gestionesCerradas;
      if (data.usuarios) this.usuariosSeguridad = data.usuarios;
      if (data.backups) this.backups = data.backups;
      if (data.unidades) this.unidades = data.unidades;
      if (data.directorioBD) this.directorioBd = data.directorioBD;
      if (typeof data.modoRed === 'boolean') this.modoRed = data.modoRed;
    } catch {
      // Mantiene valores por defecto si el almacenamiento está dañado
    }
  }

  // --- MÉTODOS ACTIVOS FIJOS ---
  agregarActivo(): void {
    this.guardarDatos();
    this.mensaje = 'Activo registrado y guardado en estado ELABORADO.';
  }


  eliminarActivo(index: number): void {
    if (this.activos[index].estadoRegistro === 'APROBADO') {
      this.mensaje = 'No se puede eliminar un activo APROBADO (use Baja por Error de Transcripción).';
      return;
    }
    this.activos.splice(index, 1);
    this.guardarDatos();
    this.mensaje = 'Registro en estado ELABORADO eliminado.';
  }

  // --- MÉTODOS UNIDAD ADMINISTRATIVA ---


  seleccionarUnidad(u: any): void {
    this.unidades.forEach((x) => (x.activa = false));
    u.activa = true;
    localStorage.setItem('vsiaf_unidad_activa', `${u.codigo} - ${u.descripcion}`);
    window.dispatchEvent(new Event('vsiaf-unidad-cambiada'));
    this.guardarDatos();
    this.mensaje = `Unidad activa seleccionada: ${u.codigo} - ${u.descripcion}.`;
  }

  eliminarUnidad(u: any): void {
    if (u.activa) {
      this.mensaje = 'No puedes eliminar la unidad que está actualmente seleccionada.';
      return;
    }
    this.unidades = this.unidades.filter((x) => x !== u);
    this.guardarDatos();
    this.mensaje = `Unidad ${u.codigo} eliminada.`;
  }

  // --- MÉTODOS LOCALIZACIÓN BD ---
  guardarLocalizacion(): void {
    this.guardarDatos();
    this.mensaje = `Directorio de BD guardado: ${this.directorioBd} (${this.modoRed ? 'Modo Multiusuario RED' : 'Modo Local'}).`;
  }
  // --- VALIDADOR DE ERRORES HTTP (EVITA 409 / DUPLICADOS) ---
  manejarErrorHttp(err: any, contexto: string): void {
    if (err?.status === 409) {
      this.mensaje = `ERROR 409 (Duplicidad): Ya existe un registro con ese código o clave en ${contexto}.`;
    } else if (err?.status === 400) {
      this.mensaje = `ERROR 400: Datos inválidos en ${contexto}. Verifique los campos obligatorios.`;
    } else {
      this.mensaje = `Error de comunicación en ${contexto} (${err?.status || 'sin conexión'}).`;
    }
  }

  // --- REGLAS DEL MANUAL VSIAF 2.0 ---

  // 1. Activos Fijos: validar antes de guardar (Nuevo / Modificar / Duplicar)
 validarActivoFijo(activo: any, esNuevo: boolean): string | null {
    const cod = String(activo.codigo || '').trim().toUpperCase();
    if (!cod) return 'El CÓDIGO del activo fijo es obligatorio.';

    if (
      esNuevo &&
      this.activos.some((a: any) => String(a.codigo || '').trim().toUpperCase() === cod)
    ) {
      return `Error de duplicación: El código "${cod}" ya existe en la base de datos.`;
    }

    if (!String(activo.descripcion || '').trim()) {
      return 'La DESCRIPCIÓN del bien es obligatoria.';
    }

    // 1. Grupo Contable y 2. Auxiliar
    if (!activo.grupoCodigo) return 'Debe seleccionar un GRUPO CONTABLE.';
    if (!activo.auxiliarCodigo) return 'Debe existir y seleccionar un AUXILIAR para el grupo contable.';

    // 3. Oficina (obligatoria y en estado ACTIVO)
    if (!activo.oficinaCodigo) return 'Debe seleccionar una OFICINA.';
    const oficina = (this.oficinas || []).find(
      (o: any) => Number(o.codigo) === Number(activo.oficinaCodigo)
    );
    if (oficina && String(oficina.estado || 'ACTIVO').toUpperCase() !== 'ACTIVO') {
      return `La oficina "${oficina.nombre || oficina.codigo}" está INACTIVA. Seleccione una oficina activa.`;
    }

    // 4. Responsable (obligatorio, ACTIVO y perteneciente a la oficina elegida)
    if (!activo.responsableCodigo) return 'Debe seleccionar un RESPONSABLE.';
    const listaResp: any[] = (oficina as any)?.responsables || (this as any).responsables || [];
    const resp = listaResp.find(
      (r: any) => Number(r.codigo) === Number(activo.responsableCodigo)
    );
    if (resp) {
      if (String(resp.estado || 'ACTIVO').toUpperCase() !== 'ACTIVO') {
        return `El responsable "${resp.nombre || resp.codigo}" está INACTIVO. Seleccione un responsable activo.`;
      }
      if (resp.oficinaCodigo && Number(resp.oficinaCodigo) !== Number(activo.oficinaCodigo)) {
        return 'El responsable seleccionado no pertenece a la oficina elegida.';
      }
    }

    // 5. Estado físico y Organismo Financiador
    if (!['Bueno', 'Regular', 'Malo'].includes(activo.estadoActivo)) {
      return 'Debe seleccionar un ESTADO ACTIVO válido (Bueno, Regular o Malo).';
    }
    if (!String(activo.orgFinanciador || '').trim()) {
      return 'Debe seleccionar un Organismo Financiador (campo obligatorio en vSIAF 2.0).';
    }

    // 6. Costo inicial válido (evita vacío, NaN, 0 o negativos)
    const costo = Number(activo.costoInicial);
    if (!Number.isFinite(costo) || costo <= 0) {
      return 'El COSTO INICIAL debe ser un número mayor a 0.';
    }

    return null;
  }

  // 2. Activos Fijos: solo se puede eliminar si está en estado ELABORADO
  puedeEliminarActivo(activo: any): boolean {
    const estado = String(activo?.estadoRegistro || activo?.estado || '').toUpperCase();
    if (estado !== 'ELABORADO') {
      this.mostrarError(
        `No se puede eliminar un activo en estado ${estado || 'APROBADO'}.\nSolo se permite eliminar registros en estado ELABORADO.`,
        'Operación Denegada'
      );
      return false;
    }
    return true;
  }

  // 3. Oficinas y Responsables: prohibido inactivar si tienen activos relacionados
  puedeInactivarOficina(codigoOficina: number): boolean {
    const tieneActivos = this.activos.some((a: any) => Number(a.oficinaCodigo) === Number(codigoOficina));
    if (tieneActivos) {
      alert('No se puede inactivar esta oficina ya que tiene activos relacionados.');
      return false;
    }
    return true;
  }

  puedeInactivarResponsable(codigoResponsable: number): boolean {
    const tieneActivos = this.activos.some((a: any) => Number(a.responsableCodigo) === Number(codigoResponsable));
    if (tieneActivos) {
      alert('No se puede inactivar el responsable ya que tiene activos relacionados.');
      return false;
    }
    return true;
  }

  validarResponsable(resp: any): string | null {
    if (!String(resp.nombre || '').trim()) return 'El nombre del Responsable es obligatorio.';
    if (!String(resp.cargo || '').trim()) return 'El Cargo es obligatorio.';
    if (!String(resp.ci || '').trim()) return 'El Carnet de Identidad (CI) es obligatorio en vSIAF 2.0.';
    if (!String(resp.expedido || '').trim()) return 'La Procedencia (Expedido) es obligatoria en vSIAF 2.0.';
    return null;
  }

  // 4. Grupos y Auxiliares: prohibido eliminar auxiliar con activos relacionados
  puedeEliminarAuxiliar(codigoGrupo: number, codigoAuxiliar: number): boolean {
    const tieneDependencias = this.activos.some(
      (a: any) => Number(a.grupoCodigo) === Number(codigoGrupo) && Number(a.auxiliarCodigo) === Number(codigoAuxiliar)
    );
    if (tieneDependencias) {
      alert('No se puede Eliminar este Auxiliar por existir Dependencias.');
      return false;
    }
    return true;
  }

  // 5. Cierre de Gestión: prohibido cerrar si hay activos en estado ELABORADO
  puedeCerrarGestion(): boolean {
    const pendientes = this.activos.filter((a: any) => a.estadoRegistro === 'ELABORADO').length;
    if (pendientes > 0) {
      alert(`No se puede cerrar la gestión: existen ${pendientes} activo(s) en estado ELABORADO. Debe aprobarlos o depurarlos primero.`);
      return false;
    }
    return true;
  }
}
