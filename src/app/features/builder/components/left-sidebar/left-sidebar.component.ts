import {
  Component,
  inject,
  OnInit
} from '@angular/core';

import { ApiService }
  from 'src/app/services/api.service';

@Component({
  selector: 'app-left-sidebar',

  templateUrl:
    './left-sidebar.component.html',

  styleUrls:
    ['./left-sidebar.component.css']
})
export class LeftSidebarComponent
  implements OnInit {

  private api =
    inject(ApiService);

  components: any[] = [];

  ngOnInit(): void {

    this.api.getComponents()
      .subscribe(response => {

        this.components =
          response.items;

      });

  }

  onDragStart(
    event: DragEvent,
    title: string,
    type: string
  ) {
    let finalTitle = title;
    let finalType = type;
    let finalDesc = '';

    if (type === 'start') {
      finalTitle = 'Start Assessment';
      finalDesc = 'Starting point of assessment';
    } else if (type === 'assessment') {
      finalTitle = 'Untitled Section';
      finalDesc = '';
    } else if (type === 'group') {
      finalTitle = 'Untitled Group';
      finalDesc = '';
    } else {
      finalTitle = title;
      finalDesc = 'Custom Node';
    }

    const data = {
      id: crypto.randomUUID(),
      title: finalTitle,
      type: finalType,
      shortDescription: finalDesc
    };

    event.dataTransfer?.setData(
      'application/json',
      JSON.stringify(data)
    );

  }

}