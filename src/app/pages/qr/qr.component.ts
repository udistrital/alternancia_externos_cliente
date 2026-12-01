import { Component, OnInit } from '@angular/core';
import { DatosIdentificacion } from 'src/app/@core/models/datos_identificacion';
import { Tercero } from 'src/app/@core/models/tercero';
import { QrService } from '../services/qrService';
import { RequestManager } from '../services/requestManager';
import { UserService } from '../services/userService';
import { environment } from './../../../environments/environment';
import Swal from 'sweetalert2';
import { PdfMakeWrapper, Img, Txt, QR, Columns, Cell, Table, DocumentDefinition, Canvas, Rect, Stack } from 'pdfmake-wrapper';
import * as pdfFonts from "pdfmake/build/vfs_fonts";
import { HttpClient } from '@angular/common/http';
import { Vinculacion } from '../../@core/models/vinculacion';
import { formatDate } from '@angular/common';
import { StorageService } from '../services/storageService';
PdfMakeWrapper.setFonts(pdfFonts);

@Component({
  selector: 'app-qr',
  templateUrl: './qr.component.html',
  styleUrls: ['./qr.component.scss']
})
export class QrComponent implements OnInit {
  fotoCarnet: string | undefined;
  selectedFile: File | null = null;
  qrValue: string;
  infoComplementariaTerceroId: number | undefined;
  tercero: Tercero | undefined;
  datosIdentificacion: DatosIdentificacion | undefined;
  imagePreview: string | ArrayBuffer | null = null;
  vinculaciones: Vinculacion[] = [];
  imagenLocal: any;
  imagen: boolean;
  errorMessage: string;
  constructor(private qrService: QrService, private userService: UserService, private request: RequestManager, private http: HttpClient, private storageService: StorageService) {

    this.qrValue = "";
    this.imagen = false;
    this.errorMessage = "";


    this.qrService.qrData$.subscribe((data) => {
      if (data !== '') {
      }
    })
  }
  async ngOnInit(): Promise<void> {
    Swal.fire({
      title: 'Cargando datos...',
      text: 'Por favor, espere un momento.',
      allowOutsideClick: false,
      allowEscapeKey: false,
      didOpen: () => {
        Swal.showLoading(); // Muestra el spinner de carga clásico
      }
    });
    await this.consultarInfo();
  }

  async consultarInfo(): Promise<void> {
    this.userService.user$.subscribe((data) => {
      this.request.get(environment.TERCEROS_SERVICE, `datos_identificacion/?query=Numero:` + data['userService']['documento'])
        .subscribe((datosInfoTercero: any) => {
          this.datosIdentificacion = {
            ...datosInfoTercero[0]
          }
          this.tercero = this.datosIdentificacion?.TerceroId;

          this.storageService.obtenerImagen(btoa("tercero_id")).then((terceroLocal) => {
            if (terceroLocal) {
              this.storageService.obtenerImagen(terceroLocal).then((imagen) => {
                if (imagen) {
                  this.imagen = true;
                  this.imagenLocal = imagen;
                } else {
                  this.request.get(environment.TERCEROS_SERVICE, `info_complementaria_tercero/?query=TerceroId.Id:${!!this.tercero ? this.tercero.Id ? this.tercero.Id : '' : ''}`
                    + `,InfoComplementariaId.CodigoAbreviacion:FOTOCARNET,Activo:true`)
                    .subscribe((fotoCarnet: any) => {
                      if (JSON.stringify(fotoCarnet[0]) !== '{}') {
                        this.imagen = true;
                        this.fotoCarnet = (JSON.parse(fotoCarnet[0].Dato)).dato;
                        this.infoComplementariaTerceroId = fotoCarnet[0].Id;
                        this.request.get(environment.GESTOR_DOCUMENTAL, 'document/' + this.fotoCarnet).subscribe((imagen_base64: any) => {
                          this.imagenLocal = imagen_base64.file;


                        },
                          error => {
                            console.error('Error al obtener la imagen:', error);
                          });
                      } else {
                        this.imagePreview = null;
                        this.imagen = false;
                        this.errorMessage = "Se requiere cargar una imagen para poder imprimir"
                      }



                    }, (error) => {
                      console.log(error);
                    });
                }
              });
            }

          });


          this.request.get(environment.TERCEROS_SERVICE, `vinculacion/?query=Activo:true,TerceroPrincipalId.Id:${!!this.tercero ? this.tercero.Id ? this.tercero.Id : '' : ''}&sortby=FechaFinVinculacion&order=desc`)
            .subscribe((datosInfoVinculaciones: any) => {
              this.vinculaciones = datosInfoVinculaciones;
              // this.vinculacionesDocente = [];
              // this.vinculacionesEstudiante = [];
              // this.vinculacionesOtros = [];
              for (let i = 0; i < this.vinculaciones.length; i++) {
                this.vinculaciones[i] = {
                  ...datosInfoVinculaciones[i],
                  ...{ FechaInicioVinculacion: this.vinculaciones[i].FechaInicioVinculacion ? this.corregirFecha(this.vinculaciones[i].FechaInicioVinculacion) : '' },
                  ...{ FechaFinVinculacion: this.vinculaciones[i].FechaFinVinculacion ? this.corregirFecha(this.vinculaciones[i].FechaFinVinculacion) : '' }
                }
                if (this.vinculaciones[i].TipoVinculacionId == 346) {
                  this.vinculaciones[i].Codigo = data['userService']['Codigo'];
                }
                if (JSON.stringify(this.vinculaciones[i]) !== '{}') {
                  this.request.get(environment.PARAMETROS_SERVICE, `parametro/?query=Id:` + this.vinculaciones[i].TipoVinculacionId)
                    .subscribe((vinculacion: any) => {
                      this.vinculaciones[i].TipoVinculacion = vinculacion['Data'][0];

                      if (this.vinculaciones[i].DependenciaId) {
                        this.request.get(environment.OIKOS_SERVICE, `dependencia/` + this.vinculaciones[i].DependenciaId)
                          .subscribe((dependencia: any) => {
                            this.vinculaciones[i].Dependencia = dependencia;
                          }, (error) => {
                            console.log(error);
                          })
                      }
                      this.asignarVinculacion(this.vinculaciones[i]);

                    })
                }
              }
              Swal.close();
            });


          this.qrValue = btoa(JSON.stringify({ IdTercero: this.tercero?.Id, cc: this.datosIdentificacion?.Numero }));
        }, (error) => {
          console.log(error);
          Swal.close();
        });

    })
  }
  base64ToBlob(base64String: string, type: string): Blob {
    // Obtener el contenido binario de la cadena base64
    const byteCharacters = atob(base64String);
    const byteArrays = [];
    for (let offset = 0; offset < byteCharacters.length; offset += 512) {
      const slice = byteCharacters.slice(offset, offset + 512);
      const byteNumbers = new Array(slice.length);
      for (let i = 0; i < slice.length; i++) {
        byteNumbers[i] = slice.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      byteArrays.push(byteArray);
    }
    // Crear un objeto Blob a partir de los byteArrays
    return new Blob(byteArrays, { type: type });
  }
  public asignarVinculacion(vinculacion: Vinculacion) {
    let idRol: number = vinculacion.TipoVinculacion.Id;


    if (idRol == 290 || idRol == 291) {
      vinculacion.TipoVinculacion.Nombre = 'CONTRATISTA';
    }
    if (idRol == 346) {
      vinculacion.TipoVinculacion.Nombre = 'ESTUDIANTE';
    }
    if (idRol == 300 || idRol == 301 || idRol == 302 || idRol == 303 || idRol == 304 || idRol == 305 || idRol == 306 || idRol == 307 || idRol == 311 || idRol == 347) {
      vinculacion.TipoVinculacion.Nombre = 'FUNCIONARIO';
    }
    if (idRol == 292 || idRol == 293 || idRol == 294 || idRol == 295 || idRol == 296 || idRol == 297 || idRol == 298 || idRol == 299) {
      vinculacion.TipoVinculacion.Nombre = 'DOCENTE';
    }
  }
  public corregirFecha(fecha: string): string {
    let fechaHora = new Date(fecha);
    fechaHora.setHours(fechaHora.getHours() + 5);
    const fechaFormateada = formatDate(fechaHora, 'dd/MM/yyyy', 'en-US');
    return fechaFormateada;
  }


  async generarCarnet(): Promise<void> {
    const pdf = new PdfMakeWrapper();

    // Tamaño de tarjeta estándar ID-1 aproximado en puntos (pt)
    pdf.pageSize({ width: 500, height: 153 });
    pdf.pageMargins([0, 0, 0, 0]);
    const imagenCarnet = 'data:image/png;base64,' + this.imagenLocal;
    // --- ANVERSO DEL CARNET ---

    pdf.add(
      new Columns([
        // Columna Izquierda: Contenedor con fondo rojo
        {
          width: 80,
          stack: [
            // Canvas simplificado sin encadenamientos complejos que rompan la estructura
            new Canvas([
              new Rect([0, 0], [200, 130]).lineColor('#000000').color('#ffffff').end,
              new Rect([0, 1], [70, 130]).color('#990011').end,
              new Rect([10, 40], [70, 80]).round(24).color('#ffffff').end
            ]).end,
            await new Img('data:image/png;base64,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')
              .width(70)
              .height(30)
              .absolutePosition(1, 1)
              .build(),
            // Imagen de la estudiante posicionada encima (Sustituir por Base64 real)
            await new Img(imagenCarnet)
              .width(45)
              .height(60)
              .absolutePosition(20, 50)
              .build(),


          ]
        },
        // Columna Derecha: Datos
        {
          width: '*',
          stack: [
            new Txt(this.tercero?.PrimerNombre?.toUpperCase() + " " + this.tercero?.SegundoNombre?.toUpperCase() + "\n" + this.tercero?.PrimerApellido?.toUpperCase() + " " + this.tercero?.SegundoApellido?.toUpperCase())
              .fontSize(10)
              .bold()
              .margin([0, 5, 0, 2])
              .color('#000000')
              .end,
            new Txt(`${this.datosIdentificacion?.TipoDocumentoId?.CodigoAbreviacion + " " + this.datosIdentificacion?.Numero}`)
              .fontSize(8)
              .color('#000000')
              .margin([0, 5, 0, 2])
              .end,
            new Txt(`${this.vinculaciones[0]?.Codigo ? this.vinculaciones[0]?.Codigo : " "}`)
              .fontSize(8)
              .color('#000000')
              .margin([0, 5, 0, 2])
              .end,
            new Txt(this.vinculaciones[0].TipoVinculacion.Nombre)
              .fontSize(8)
              .bold()
              .color('#ffffff')
              .background('#000000')
              .margin([0, 5, 0, 2])
              .end,
            new Table([
              [
                new Txt(this.vinculaciones[0].Dependencia.Nombre)
                  .color('#990011')
                  .bold()
                  .fontSize(8)
                  .end
              ]
            ])
              .widths([130]) // <- TABLA: Aquí 'widths' sí existe y recibe un array con el ancho
              .layout('noBorders') // <- Oculta las líneas de la tabla
              .margin([0, 5, 0, 2])
              .end,
            new Txt(this.vinculaciones[0].Activo ? 'ACTIVO' : 'INACTIVO')
              .fontSize(6)
              .color('#000000')
              .margin([0, 5, 0, 2])
              .end
          ]
        }
      ]).end
    );
    const qrImagen = new QR(this.qrValue)
      .fit(90)

      .absolutePosition(280, 40) // Posición centrada horizontalmente y un poco más abajo
      .end;
    const fondoBlanco = new Canvas([
      new Rect([0, 0], [200, 130]).lineColor('#000000').color('#ffffff').end
    ])
      .absolutePosition(230, 0) // Sube un poco para solapar la foto armónicamente
      .end;
    pdf.add(fondoBlanco);
    pdf.add(await new Img('data:image/png;base64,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').fit([260, 40]).absolutePosition(275, 1).build());
    pdf.add(qrImagen);

    pdf.create().print();
  }



  //para carnet de forma vertical
  async imprimirPdf(): Promise<void> {
    const pdf = new PdfMakeWrapper();
    const doc = new DocumentDefinition();
    // Dimensiones en puntos (Proporciones de un carnet ID vertical estándar)
    doc.pageSize({ width: 160, height: 490 });
    doc.pageMargins([0, 0, 0, 0]); // Márgenes en 0 para layouts limpios

    // 2. Fondo Azul con bordes redondeados superiores (Mapeado con Canvas)
    const fondoAzul = new Canvas([
      new Rect([0, 0], [160, 100]).color('#7f1d1d').end
    ])
      .absolutePosition(0, 0) // Sube un poco para solapar la foto armónicamente
      .end;
    const fondoBlanco = new Canvas([
      new Rect([5, 5], [160, 160]).lineColor('#000000').color('#ffffff').end
    ])
      .absolutePosition(0, 290) // Sube un poco para solapar la foto armónicamente
      .end;

    const fondoBlanco2 = new Canvas([
      new Rect([0, 0], [100, 100]).round(24).color('#ffffff').end
    ])
      .absolutePosition(30, 65) // Sube un poco para solapar la foto armónicamente
      .end;
    const nombres = new Txt(this.tercero?.PrimerNombre?.toUpperCase() + " " + this.tercero?.SegundoNombre?.toUpperCase() + "\n" + this.tercero?.PrimerApellido?.toUpperCase() + " " + this.tercero?.SegundoApellido?.toUpperCase())
      .bold()
      .color('#000000')
      .fontSize(12)
      .lineHeight(1.15)
      .margin([0, 0, 0, 6])
      .end;
    const espacio = new Txt(`\n`).end;
    const identificacion = new Txt(`${this.datosIdentificacion?.TipoDocumentoId?.CodigoAbreviacion + " " + this.datosIdentificacion?.Numero}`)
      .color('#000000')
      .fontSize(10)
      .margin([0, 0, 0, 2])
      .end;
    const codigoVinculacion = new Txt(`${this.vinculaciones[0]?.Codigo ? this.vinculaciones[0]?.Codigo : " "}`)
      .fontSize(10)
      .color('#000000')
      .margin([0, 0, 0, 2])
      .end;
    const programaCargo = new Table([
      [
        new Txt(this.vinculaciones[0].Dependencia.Nombre)
          .color('#990011')
          .bold()
          .fontSize(6)
          .end
      ]
    ])
      .widths([130]) // <- TABLA: Aquí 'widths' sí existe y recibe un array con el ancho
      .layout('noBorders') // <- Oculta las líneas de la tabla
      .margin([0, 5, 0, 2])
      .end;
    const estado = new Txt(this.vinculaciones[0].Activo ? 'ACTIVO' : 'INACTIVO')
      .color('#000000')
      .fontSize(9.5)
      .margin([0, 0, 0, 15])
      .end;

    // 5. El componente de Imagen del QR
    const qrImagen = new QR(this.qrValue)
      .width(70)
      .height(70)
      .absolutePosition(10, 300) // Posición centrada horizontalmente y un poco más abajo
      .end;
    const badgeRol = new Stack([
      new Canvas([
        new Rect([0, 0], [130, 20]).round(4).color('#b71c1c').end
      ]).end,
      new Txt(this.vinculaciones[0].TipoVinculacion.Nombre)
        .color('#ffffff')
        .bold()
        .fontSize(8.5)
        .margin([10, -14, 0, 0]) // Centrado vertical manual sobre el rectángulo
        .end
    ])
      .margin([0, 25, 0, 28])
      .end;

    const imagenCarnet = 'data:image/png;base64,' + this.imagenLocal;


    // --- CAPA DE CONTENIDO INTERNO ---
    const contenedorInterno = new Stack([
      fondoBlanco2,
      await new Img('data:image/png;base64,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')
        .width(160)
        .height(40)
        .absolutePosition(0, 0)
        .build(),
      badgeRol,
      await new Img(imagenCarnet).margin([35, 0, 0, 0]).fit([100, 100]).build(),
      nombres,
      identificacion,
      codigoVinculacion,
      programaCargo,
      estado
    ])
      .absolutePosition(10, 15) // Margen de separación de los bordes del carnet
      .end;


    pdf.add(fondoAzul);
    pdf.add(contenedorInterno);
    pdf.add(fondoBlanco);
    pdf.add(qrImagen);
    // Abrir visor de impresión nativo del navegador
    pdf.create().print();
  }





}
