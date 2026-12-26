import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/guards';
import { ChangePassword, ConfirmEmail, ForgotPassword, Login, Manage, Register, ResetPassword } from './pages/account/account';
import { GroupDetails, GroupEdit, GroupsList } from './pages/admin/groups';
import { RoleDetails, RoleEdit, RolesList } from './pages/admin/roles';
import { UserDetails, UserEdit, UsersList } from './pages/admin/users';
import { ArticoliList, ArticoloDetails, ArticoloEdit } from './pages/articoli/articoli';
import { About, Contact, Forbidden, Home, NotFound } from './pages/simple';

const admin = [roleGuard('Admin')];
const confirmDelete = { confirmDelete: true };

// Le protezioni delle rotte evitano di mostrare pagine inutilizzabili;
// i dati restano protetti dal server, che controlla il privilegio a ogni chiamata.
export const routes: Routes = [
  { path: '', component: Home, title: 'IdentityRbacAngular' },
  { path: 'about', component: About, canActivate: [authGuard], title: 'About' },
  { path: 'contact', component: Contact, title: 'Contact' },

  { path: 'account/login', component: Login, title: 'Log in' },
  { path: 'account/register', component: Register, title: 'Register' },
  { path: 'account/confirm-email', component: ConfirmEmail, title: 'Confirm Email' },
  { path: 'account/forgot-password', component: ForgotPassword, title: 'Forgot your password?' },
  { path: 'account/reset-password', component: ResetPassword, title: 'Reset password' },
  { path: 'manage', component: Manage, canActivate: [authGuard], title: 'Manage' },
  { path: 'manage/change-password', component: ChangePassword, canActivate: [authGuard], title: 'Change Password' },

  { path: 'articoli', component: ArticoliList, canActivate: [roleGuard('Admin', 'Articolo_Read')], title: 'Articoli' },
  { path: 'articoli/new', component: ArticoloEdit, canActivate: [roleGuard('Articolo_Create')], title: 'Create' },
  { path: 'articoli/:id', component: ArticoloDetails, canActivate: [roleGuard('Admin', 'Articolo_Read')], title: 'Details' },
  { path: 'articoli/:id/edit', component: ArticoloEdit, canActivate: [roleGuard('Articolo_Edit')], title: 'Edit' },
  { path: 'articoli/:id/delete', component: ArticoloDetails, canActivate: [roleGuard('Articolo_Delete')], data: confirmDelete, title: 'Delete' },

  { path: 'roles', component: RolesList, canActivate: admin, title: 'Roles' },
  { path: 'roles/new', component: RoleEdit, canActivate: admin, title: 'Create' },
  { path: 'roles/:id', component: RoleDetails, canActivate: admin, title: 'Details' },
  { path: 'roles/:id/edit', component: RoleEdit, canActivate: admin, title: 'Edit' },
  { path: 'roles/:id/delete', component: RoleDetails, canActivate: admin, data: confirmDelete, title: 'Delete' },

  { path: 'groups', component: GroupsList, canActivate: admin, title: 'Groups' },
  { path: 'groups/new', component: GroupEdit, canActivate: admin, title: 'Create' },
  { path: 'groups/:id', component: GroupDetails, canActivate: admin, title: 'Details' },
  { path: 'groups/:id/edit', component: GroupEdit, canActivate: admin, title: 'Edit' },
  { path: 'groups/:id/delete', component: GroupDetails, canActivate: admin, data: confirmDelete, title: 'Delete' },

  { path: 'users', component: UsersList, canActivate: admin, title: 'Users' },
  { path: 'users/new', component: UserEdit, canActivate: admin, title: 'Create' },
  { path: 'users/:id', component: UserDetails, canActivate: admin, title: 'Details' },
  { path: 'users/:id/edit', component: UserEdit, canActivate: admin, title: 'Edit' },
  { path: 'users/:id/delete', component: UserDetails, canActivate: admin, data: confirmDelete, title: 'Delete' },

  { path: 'forbidden', component: Forbidden, title: 'Forbidden' },
  { path: '**', component: NotFound, title: 'Not found' },
];
