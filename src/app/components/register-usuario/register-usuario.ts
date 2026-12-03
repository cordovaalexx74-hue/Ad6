import { CommonModule } from "@angular/common";
import { Component, signal } from "@angular/core";
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from "@angular/forms";
import { Auth } from "../../services/auth";
import { Router } from "@angular/router";
import Swal from "sweetalert2";

@Component({
  selector: "app-register-usuario",
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: "./register-usuario.html",
  styleUrl: "./register-usuario.css",
})
export class RegisterUsuario {
  Registroform: FormGroup;
  mensajeError = signal<string>("");
  mensajeExito = signal<string>("");

  constructor(
    private fb: FormBuilder,
    private authService: Auth,
    private router: Router,
  ) {
    this.Registroform = this.fb.group(
      {
        nombre: ["", [Validators.required, Validators.minLength(5)]],
        correo: ["", [Validators.required, Validators.email]],
        fechaNacimiento: ["", [Validators.required, this.mayorEdadValidator]],
        password: ["", [Validators.required, Validators.minLength(8)]],
        confirmpassword: ["", [Validators.required]],
      },
      { validators: this.passwordMatchValidator },
    );
  }

  mayorEdadValidator(control: AbstractControl): ValidationErrors | null {
    if (!control.value) return null;
    const fechaSeleccionada = new Date(control.value);
    const hoy = new Date();
    let edad = hoy.getFullYear() - fechaSeleccionada.getFullYear();
    const mes = hoy.getMonth() - fechaSeleccionada.getMonth();
    if (mes < 0 || (mes === 0 && hoy.getDate() < fechaSeleccionada.getDate())) {
      edad--;
    }
    return edad >= 18 ? null : { menordeEdad: true };
  }

  passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
    const password = group.get("password")?.value;
    const confirmpassword = group.get("confirmpassword")?.value;
    const confirmControl = group.get("confirmpassword");

    if (password !== confirmpassword) {
      confirmControl?.setErrors({ passwordNoCoincide: true });
      return { passwordNoCoincide: true };
    } else {
      if (confirmControl?.hasError("passwordNoCoincide")) {
        confirmControl.setErrors(null);
      }
      return null;
    }
  }

  onRegister() {
    this.mensajeError.set("");
    this.mensajeExito.set("");

    if (this.Registroform.invalid) {
      this.Registroform.markAllAsTouched();
      Swal.fire({
        icon: "warning",
        title: "Formulario inválido",
        text: "Por favor completa todos los campos correctamente antes de continuar.",
        confirmButtonText: "Entendido",
        confirmButtonColor: "#f0ad4e",
      });
      return;
    }

    const nombreCompleto = this.Registroform.value.nombre.trim();
    const espacioIndex = nombreCompleto.indexOf(" ");

    let nombre = nombreCompleto;
    let apellido = "No especificado";

    if (espacioIndex !== -1) {
      nombre = nombreCompleto.substring(0, espacioIndex);
      apellido = nombreCompleto.substring(espacioIndex + 1);
    }

    const datosParaEnviar = {
      nombre: nombre,
      apellido: apellido,
      correo: this.Registroform.value.correo,
      contrasena: this.Registroform.value.password,
    };

    this.authService.registrarCliente(datosParaEnviar).subscribe({
      next: (res) => {
        if (res.ok) {
          Swal.fire({
            icon: "success",
            title: "¡Registro exitoso!",
            text: "¡Registro completado con éxito! Redirigiendo al login...",
            timer: 2000,
            showConfirmButton: false,
          }).then(() => {
            this.router.navigate(["/home"]);
          });
          this.Registroform.reset();
        }
      },
      error: (err) => {
        console.error(err);
        const errorMsg =
          err.error?.mensaje || "Hubo un error al registrar el cliente.";
        this.mensajeError.set(errorMsg);
        Swal.fire({
          icon: "error",
          title: "Error de registro",
          text: errorMsg,
          confirmButtonText: "Cerrar",
          confirmButtonColor: "#d33",
        });
      },
    });
  }
}
