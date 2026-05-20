import { Injectable, inject } from '@angular/core';

import { HttpClient } from '@angular/common/http';

import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ApiService {

  private http = inject(HttpClient);




  private baseUrl =
    'http://localhost:8080/api';

  getComponents(): Observable<any> {

    return this.http.get(
      `${this.baseUrl}/components`
    );

  }

  saveLearningPath(payload: any) {
    return this.http.post(
      'http://localhost:8080/api/learning-paths',
      payload
    );

  }
  getLearningPaths() {
    return this.http.get(
      `http://localhost:8080/api/learning-paths`
    );
  }

  getLearningPath(id: number) {
    return this.http.get(
      `http://localhost:8080/api/learning-paths/${id}`
    );
  }


}