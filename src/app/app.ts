import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { TemplatePickerComponent } from '@features/templates/template-picker.component';
import { NavbarComponent } from '@shared/components/navbar/navbar.component';

@Component({
  selector: 'app-root',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, NavbarComponent, TemplatePickerComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {}
