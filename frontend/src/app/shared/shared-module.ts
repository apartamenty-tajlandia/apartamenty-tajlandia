import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ApartmentCardComponent } from './components/apartment-card/apartment-card';
import { FlagComponent } from './components/flag/flag';
import { FooterComponent } from './components/footer/footer';
import { HeaderComponent } from './components/header/header';
import { IconComponent } from './components/icon/icon';
import { InquiryFormComponent } from './components/inquiry-form/inquiry-form';
import { OwnershipCardsComponent } from './components/ownership-cards/ownership-cards';
import { PhotoGalleryComponent } from './components/photo-gallery/photo-gallery';
import { StatusDialogComponent } from './components/status-dialog/status-dialog';
import { LocalizePipe } from './pipes/localize-pipe';
import { PricePipe } from './pipes/price-pipe';

const DECLARATIONS = [
  ApartmentCardComponent,
  FlagComponent,
  FooterComponent,
  HeaderComponent,
  IconComponent,
  InquiryFormComponent,
  OwnershipCardsComponent,
  PhotoGalleryComponent,
  StatusDialogComponent,
  LocalizePipe,
  PricePipe,
];

@NgModule({
  declarations: DECLARATIONS,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  exports: [...DECLARATIONS, CommonModule, ReactiveFormsModule, RouterModule],
})
export class SharedModule {}
