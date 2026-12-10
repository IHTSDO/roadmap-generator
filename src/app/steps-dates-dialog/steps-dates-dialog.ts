import {Component, OnInit, Inject} from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import * as ClassicEditor from '@ckeditor/ckeditor5-build-classic';
import { activeDependencies, scheduleSteps } from '../schedule';

@Component({
    selector: 'steps-dates-dialog',
    templateUrl: 'setps-dates-dialog.html',
    styleUrls: ['setps-dates-dialog.css']
  })
  export class StepsDatesDialog {
    public Editor = ClassicEditor;

    constructor(
      public dialogRef: MatDialogRef<StepsDatesDialog>,
      @Inject(MAT_DIALOG_DATA) public data: any,
    ) {}
  
    onNoClick(): void {
      this.dialogRef.close();
    }

    private titles(): string[] {
      return this.data.selectedSteps.map((step: any) => step.step.opSelector);
    }

    /** Steps in this roadmap that must finish before the given step starts. */
    dependenciesOf(step: any): string[] {
      return activeDependencies(step.step.opSelector, this.titles());
    }

    /** Recomputes every step's dates from typical durations and dependencies, within the roadmap timeframe. */
    autoSchedule() {
      if (!this.data.roadmapStart || !this.data.roadmapEnd) {
        return;
      }
      const schedule = scheduleSteps(this.titles(), new Date(this.data.roadmapStart), new Date(this.data.roadmapEnd), this.data.pace || 1);
      this.data.selectedSteps.forEach((step: any, index: number) => {
        step.dateStart = schedule[index].dateStart;
        step.dateEnd = schedule[index].dateEnd;
      });
    }

    addMilestone(step:any) {
      if (!step.milestones) {
        step.milestones = [];
      }
      step.milestones.push({ name: 'New milestone', text: '', date: new Date() })
    }
    removeMilestone(step: any, milestoneName:any) {
      console.log( step.milestones, milestoneName)
      step.milestones.splice(step.milestones.findIndex(function(i: any){
        return i.name === milestoneName;
      }), 1);
      console.log( step.milestones)
      // step.milestones = step.milestones.filter(function(el: any) {
      //   return --el["name"] == milestoneName;
      // });
    }
  }