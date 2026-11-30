import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-notification-button',
  styleUrl: './notification-button.component.scss',
  templateUrl: './notification-button.component.html',
})
export class NotificationButtonComponent {
  readonly unreadCount = input(0);
  readonly ariaLabel = computed(() =>
    this.unreadCount() > 0
      ? `Notificaciones, ${this.unreadCount()} sin leer`
      : 'Notificaciones',
  );
}
