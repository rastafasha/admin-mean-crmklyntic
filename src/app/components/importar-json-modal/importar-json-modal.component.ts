import { Component, EventEmitter, Output } from '@angular/core';
import { ProspectoService } from 'src/app/services/prospecto.service';

@Component({
  selector: 'app-importar-json-modal',
  standalone:false,
  templateUrl: './importar-json-modal.component.html',
  styleUrl: './importar-json-modal.component.css'
})
export class ImportarJsonModalComponent {

  @Output() onImportacionExitosa = new EventEmitter<void>(); // Para recargar la tabla en el padre
  @Output() onCerrar = new EventEmitter<void>();
  @Output() refreshProjectList: EventEmitter<void> = new EventEmitter<void>();

  jsonTexto: string = '';
  cargando: boolean = false;
  mensajeError: string = '';
  resultadoImportacion: any = null;
  totalDetectados: number = 0;

  constructor(private prospectoService: ProspectoService) {}

  // 1. Leer archivo .json seleccionado desde el input file
  onArchivoSeleccionado(event: any) {
    this.mensajeError = '';
    this.resultadoImportacion = null;
    const archivo: File = event.target.files[0];

    if (!archivo) return;

    if (!archivo.name.endsWith('.json')) {
      this.mensajeError = 'Por favor selecciona un archivo con extensión .json';
      return;
    }

    const reader = new FileReader();
    reader.onload = (e: any) => {
      this.jsonTexto = e.target.result;
    };
    reader.readAsText(archivo);
  }

  // 2. Validar y enviar al backend
  procesarYSubir() {
    this.mensajeError = '';
    this.resultadoImportacion = null;

    if (!this.jsonTexto.trim()) {
      this.mensajeError = 'Debes subir un archivo JSON o pegar el contenido.';
      return;
    }

    try {
      const dataParseada = JSON.parse(this.jsonTexto);
      // Soporta tanto un arreglo directo [...] como un objeto { "prospectos": [...] }
      const listaProspectos = Array.isArray(dataParseada) ? dataParseada : dataParseada.prospectos;

      if (!listaProspectos || !Array.isArray(listaProspectos) || listaProspectos.length === 0) {
        this.mensajeError = 'El JSON debe contener una lista válida de médicos.';
        return;
      }

      this.cargando = true;
      this.prospectoService.importarProspectosJson(listaProspectos).subscribe({
        next: (resp: any) => {
          this.cargando = false;
          this.resultadoImportacion = resp;
          this.onImportacionExitosa.emit(); // Avisa a la tabla principal que se actualice
          this.refreshProjectList.emit();
        },
        error: (err) => {
          this.cargando = false;
          this.mensajeError = err.error?.msg || 'Error al conectar con el servidor.';
        }
      });

    } catch (e) {
      this.mensajeError = 'El formato del JSON no es válido. Revisa comas y comillas.';
    }
  }

  // Ayuda rápida para rellenar un ejemplo en el textarea
  cargarPlantillaEjemplo() {
    const ejemplo = [
      {
        nombre: "Carlos",
        apellido: "Méndez",
        email: "drcarlosmendez@gmail.com",
        rrss: "@drcarlosmendez",
        ubicacion: "Caracas",
        phone: "04141234567"
      }
    ];
    this.jsonTexto = JSON.stringify(ejemplo, null, 2);
  }

  // método para validar en tiempo real al escribir o subir archivo:
validarVistaPrevia() {
  this.mensajeError = '';
  this.totalDetectados = 0;

  if (!this.jsonTexto.trim()) return;

  try {
    const data = JSON.parse(this.jsonTexto);
    const lista = Array.isArray(data) ? data : data.prospectos;
    if (Array.isArray(lista)) {
      this.totalDetectados = lista.length;
    }
  } catch (e) {
    // Mientras el usuario escribe, ignoramos el error hasta que termine
  }
}
}
