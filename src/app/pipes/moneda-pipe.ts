import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'moneda',
})
export class MonedaPipe implements PipeTransform {
  transform(valor: number | null | undefined): string {
    const numero = Number(valor) || 0;
    return '$' + numero.toFixed(2);
  }
}
