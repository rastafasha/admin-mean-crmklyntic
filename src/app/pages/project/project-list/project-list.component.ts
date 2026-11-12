import { Component, Input, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Doctor } from 'src/app/models/doctor';
import { Speciality } from 'src/app/models/speciality';
import { User } from 'src/app/models/user';
import { BusquedasService } from 'src/app/services/busqueda.service';
import { DoctorService } from 'src/app/services/doctor.service';
import { SpecialityService } from 'src/app/services/speciality.service';
import { UserService } from 'src/app/services/user.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-project-list',
  templateUrl: './project-list.component.html',
  styleUrls: ['./project-list.component.css'],
  standalone: false
})
export class ProjectListComponent implements OnInit {
  @Input() displaycomponent: string = 'block';
  @Input() limit!: number;
  @Input() userprofile!: User;

  selectedType: string = '';
  selectedEstado: string = '';
  selectedtipoClinica: string = '';

  title: string = 'Proyectos';
  doctors: Doctor[] = [];
  query: string = '';
  p: number = 1;
  count: number = 6;
  loading: boolean = false;
  specialities: Speciality[];
  selectedProject: Doctor;
  usuario: any;
  usuario_id: any;

  mostrarModalJson: boolean = false;
  totalDoctors: number = 0;

  constructor(
    private projectService: DoctorService,
    private busquedasService: BusquedasService,
    private categoriaService: SpecialityService,
    private userService: UserService,
    private activatedRoute: ActivatedRoute,

  ) {
    let USER = localStorage.getItem('user');
    this.usuario = JSON.parse(USER ? USER : '');
  }



  ngOnInit(): void {
    this.getCategories();
    this.activatedRoute.params.subscribe((resp: any) => {
      this.usuario_id = resp.id;
      // this.cargarPresupuesto();
      if (this.usuario_id) {
        this.getProjectsByUser(this.usuario_id);
      }
    })


    if (this.usuario.role === 'PARTNER') {
      // this.usuario.uid = this.usuario_id;
      this.getProjectsByUser(this.usuario.uid);

    } else {
      this.getDoctors();
    }

  }
  
  getDoctors(pagina: number = 1) {
    this.loading = true;
    this.p = pagina; // 👈 Actualizamos la página actual seleccionada en el paginador

    this.projectService.getProjects(this.p, this.count).subscribe({
      next: (resp: any) => {
        this.doctors = resp.doctors || [];
        this.totalDoctors = resp.total || 0; // 👈 Guardamos el total real para NgxPagination
        this.loading = false;
      },
      error: (err) => {
        console.error('Error cargando doctores:', err);
        this.loading = false;
      }
    });
  }

  getProjectsByUser(id: string) {
    this.loading = true;
    this.projectService.getByUser(id).subscribe((resp: any) => {
      this.doctors = resp;
      this.loading = false;
    })
  }

  getCategories() {
    this.categoriaService.getSpecialities().subscribe((resp: any) => {
      this.specialities = resp;
    })

  }

  onEditProject(project: Doctor) {
    this.selectedProject = project;
  }

  onDeleteProject(project: Doctor) {
    this.selectedProject = project;

    Swal.fire({
      title: 'Estas Seguro?',
      text: "No podras recuperarlo!",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Si, Borrar!'
    }).then((result) => {
      if (result.isConfirmed) {
        this.projectService.deleteDoctor(project._id).subscribe((resp: any) => {
          this.getDoctors();
        })
        Swal.fire(
          'Borrado!',
          'El Archivo fue borrado.',
          'success'
        )
        this.getDoctors();
      }
    });

  }
  search() {
    // CASO 1: No hay término de búsqueda escrito en el input
    if (!this.query || this.query.trim() === '') {

      // Subcaso A: Seleccionó una categoría (con o sin estado)
      if (this.selectedType) {
        this.loading = true;
        return this.projectService.getProjectsByCategory(this.selectedType, this.selectedEstado)
          .subscribe((resp: any) => {
            this.doctors = resp.doctors || [];
            this.projectService.emitFilteredDoctors(resp);
            this.loading = false;
          });
      }

      // NUEVO Subcaso B: Seleccionó Tipo de Clínica Y Estado al mismo tiempo
      // (Asegúrate de que tu servicio 'searchByCollection' acepte un 4to parámetro para tipoClinica)
      else if (this.selectedEstado && this.selectedtipoClinica) {
        this.loading = true;
        return this.busquedasService.searchByCollection('doctors', '', this.selectedEstado, this.selectedtipoClinica)
          .subscribe((resp: any) => {
            this.doctors = resp.resultados || [];
            this.projectService.emitFilteredDoctors(this.doctors);
            this.loading = false;
          });
      }

      // Subcaso C: SÓLO hay tipo de clínica
      else if (this.selectedtipoClinica) {
        // OJO: Si el 3er parámetro es el estado, envía null/vacío antes de la clínica
        this.loading = true;
        return this.busquedasService.searchByCollection('doctors', '', null, this.selectedtipoClinica)
          .subscribe((resp: any) => {
            this.doctors = resp.resultados || [];
            this.projectService.emitFilteredDoctors(this.doctors);
            this.loading = false;
          });
      }

      // Subcaso D: SÓLO hay un estado seleccionado
      else if (this.selectedEstado) {
        this.loading = true;
        return this.busquedasService.searchByCollection('doctors', '', this.selectedEstado)
          .subscribe((resp: any) => {
            this.doctors = resp.resultados || [];
            this.projectService.emitFilteredDoctors(this.doctors);
            this.loading = false;
          });
      }

      // Subcaso E: Sin filtros seleccionados
      else {
        this.ngOnInit();
        return;
      }
    }

    // CASO 2: Sí hay un término de búsqueda en el input de texto
    else {
      this.loading = true; // Buena práctica activar el loading aquí también

      // CORRECCIÓN: Pasamos this.query, luego el estado (si existe) y por último el tipo de clínica
      return this.busquedasService.searchGlobal(this.query, this.selectedEstado, this.selectedtipoClinica)
        .subscribe((resp: any) => {
          // Ajusta 'resp.resultados' o 'resp.projects' según lo que devuelva tu backend en searchGlobal
          let filteredProjects = resp.resultados || resp.doctors || [];

          // Si además tenías el filtro de categoría (selectedType) en el frontend:
          if (this.selectedType) {
            filteredProjects = filteredProjects.filter(
              (project: any) => project.category?.nombre === this.selectedType
            );
          }

          this.doctors = filteredProjects;
          this.projectService.emitFilteredDoctors(filteredProjects);
          this.loading = false;
        }, (error) => {
          this.loading = false;
          console.error(error);
        });
    }

  }







  PageSize() {
    this.query = '';
    this.selectedType = '';
    this.selectedEstado = '';
    this.selectedtipoClinica = '';
    this.ngOnInit();

  }
  openEditModal(): void {
    this.selectedProject = null;
  }

  onCloseModal(): void {
    this.selectedProject = null;
  }

}

