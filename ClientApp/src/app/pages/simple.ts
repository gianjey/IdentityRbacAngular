import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from '../core/auth';

@Component({
  imports: [RouterLink],
  template: `
    <div class="p-5 mb-4 bg-light rounded-3">
      <h1 class="display-5">IdentityRbacAngular</h1>
      <p class="lead">Users, roles and privileges with ASP.NET Core Identity and Angular.</p>
      <p>
        A user belongs to one or more groups (the roles); every group grants a set of privileges;
        every API endpoint declares the privilege it requires.
      </p>
      @if (auth.authenticated()) {
        <a class="btn btn-primary" routerLink="/manage">Your account</a>
      } @else {
        <a class="btn btn-primary" routerLink="/account/login">Log in</a>
      }
    </div>
    <div class="row">
      <div class="col-md-4">
        <h2 class="h4">Privileges</h2>
        <p>Named permissions such as <code>Articolo_Edit</code>, checked by the API with <code>RequireRoles("...")</code>.</p>
      </div>
      <div class="col-md-4">
        <h2 class="h4">Groups</h2>
        <p>A group collects the privileges of a role, for example <em>Users</em> or <em>SuperAdmins</em>.</p>
      </div>
      <div class="col-md-4">
        <h2 class="h4">Users</h2>
        <p>A user gets the privileges of all the groups it belongs to.</p>
      </div>
    </div>
  `,
})
export class Home {
  protected readonly auth = inject(Auth);
}

@Component({
  template: `
    <h1>About.</h1>
    <p class="lead">This page is visible only to users who have logged in.</p>
    <p>It needs no privilege: the route only asks for an authenticated user.</p>
  `,
})
export class About {}

@Component({
  template: `
    <h1>Contact.</h1>
    <p class="lead">This page is public.</p>
  `,
})
export class Contact {}

@Component({
  imports: [RouterLink],
  template: `
    <h1 class="text-danger">403</h1>
    <p class="lead">You do not have the privilege required to open this page.</p>
    <p><a class="btn btn-outline-secondary" routerLink="/">Back to Home</a></p>
  `,
})
export class Forbidden {}

@Component({
  imports: [RouterLink],
  template: `
    <h1 class="text-danger">404</h1>
    <p class="lead">The page or the item you asked for does not exist.</p>
    <p><a class="btn btn-outline-secondary" routerLink="/">Back to Home</a></p>
  `,
})
export class NotFound {}
