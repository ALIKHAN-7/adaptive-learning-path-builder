import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { BuilderPageComponent } from './features/builder/pages/builder-page/builder-page.component';
import { LeftSidebarComponent } from './features/builder/components/left-sidebar/left-sidebar.component';
import { CanvasComponent } from './features/builder/components/canvas/canvas.component';
import { PropertiesPanelComponent } from './features/builder/components/properties-panel/properties-panel.component';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

@NgModule({
  declarations: [
    AppComponent,
    BuilderPageComponent,
    LeftSidebarComponent,
    CanvasComponent,
    PropertiesPanelComponent
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    BrowserAnimationsModule,
    HttpClientModule,
    FormsModule,
    ReactiveFormsModule
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }
