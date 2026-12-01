import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { PagesRoutingModule } from './pages-routing.module';
import { DashboardComponent } from './dashboard/dashboard.component';
import { PagesComponent } from './pages.component';
import { InformacionBasicaComponent } from './informacion-basica/informacion-basica.component';
import { CarnetComponent } from './carnet/carnet.component';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';
import { RequestManager } from './services/requestManager';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatRadioModule } from '@angular/material/radio';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule, MatLabel } from '@angular/material/form-field';
import { MatStepperModule } from '@angular/material/stepper';
import { MAT_MOMENT_DATE_FORMATS, MomentDateAdapter, MAT_MOMENT_DATE_ADAPTER_OPTIONS, } from '@angular/material-moment-adapter';
import { MatNativeDateModule, DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MatGridListModule } from '@angular/material/grid-list';
import { SaludActualComponent } from './salud-actual/salud-actual.component';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner'
import { PreexistenciaComponent } from './preexistencia/preexistencia.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { OasGridColsDirective } from './directives/oas-grid-cols.directive';
import { QrCodeModule } from 'ng-qrcode';
import { QrComponent } from './qr/qr.component';
import { MatTabsModule } from '@angular/material/tabs';
import { Ng2SmartTableModule } from 'ng2-smart-table';
import { QrscanComponent } from './qrscan/qrscan.component';
import { ZXingScannerModule } from '@zxing/ngx-scanner';
import { UtilService } from './services/utilService';
import { UserService } from './services/userService';
import { InterceptorService } from '../loader/interceptor.service';
import { MatMenuModule } from '@angular/material/menu';
import { VehiculoComponent } from './vehiculo/vehiculo.component';
import { VehiculoFormDialogComponent } from './vehiculo/vehiculo-form-dialog.component';
import { MatDialogModule } from '@angular/material/dialog';
import { QrscanBlueComponent } from './qrscanblue/qrscanblue.component';
import { RouterModule } from '@angular/router';


const pagesComponents = [
  DashboardComponent,
  PagesComponent,
  InformacionBasicaComponent,
  SaludActualComponent,
  PreexistenciaComponent,
  CarnetComponent,
  VehiculoComponent,
  VehiculoFormDialogComponent,

];

const materialModules = [
  MatCardModule,
  MatListModule,
  MatIconModule,
  MatInputModule,
  MatSelectModule,
  MatCheckboxModule,
  MatDatepickerModule,
  MatNativeDateModule,
  MatFormFieldModule,
  MatGridListModule,
  MatExpansionModule,
  MatButtonModule,
  MatStepperModule,
  MatRadioModule,
  MatProgressBarModule,
  MatProgressSpinnerModule,
  MatTabsModule,
  MatMenuModule,
  MatTooltipModule,
  MatDialogModule
];
@NgModule({
  declarations: [
    ...pagesComponents,
    OasGridColsDirective,
    QrscanBlueComponent,
    QrscanComponent,
    QrComponent,
  ],
  imports: [
    ZXingScannerModule,
    HttpClientModule,
    CommonModule,
    FormsModule,
    RouterModule,
    ReactiveFormsModule,
    PagesRoutingModule,
    QrCodeModule,
    Ng2SmartTableModule,
    ...materialModules
  ],
  providers: [
    RequestManager,
    MatDatepickerModule,
    { provide: HTTP_INTERCEPTORS, useClass: InterceptorService, multi: true },
    { provide: MAT_DATE_LOCALE, useValue: 'es-CO' },
    { provide: DateAdapter, useClass: MomentDateAdapter, deps: [MAT_DATE_LOCALE, MAT_MOMENT_DATE_ADAPTER_OPTIONS] },
    { provide: MAT_DATE_FORMATS, useValue: MAT_MOMENT_DATE_FORMATS }
  ]
})
export class PagesModule { }
