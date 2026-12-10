import {Component, OnInit, Inject} from '@angular/core';
import {MatDialog, MatDialogRef, MAT_DIALOG_DATA} from '@angular/material/dialog';
import {MatSnackBar} from '@angular/material/snack-bar';
import {faFlagCheckered, faCheck, faClipboardList, faNetworkWired, faGraduationCap, faUsers, faList, faEdit} from '@fortawesome/free-solid-svg-icons';
import {backgrounds} from './roadmap-content/background';
import {visionIntro, visions} from  './roadmap-content/vision';
import {currentStates} from './roadmap-content/current-states';
import {goalsIntro, goals} from './roadmap-content/goals';
import {clinicalFocusIntro, clinicalFocus} from './roadmap-content/clinical-focus';
import {steps, stepsIntro} from './roadmap-content/steps';
import {projects} from './roadmap-content/projects';
import {closings} from './roadmap-content/closing';
import { EditorSingleDialogComponent } from './editor-single-dialog/editor-single-dialog.component';
import { EditorListDialogComponent } from './editor-list-dialog/editor-list-dialog.component';
import { StepsDatesDialog } from './steps-dates-dialog/steps-dates-dialog';
import { GanttDialog } from './gantt-dialog/gantt-dialog';
import { TimelineDialog } from './timeline-dialog/timeline-dialog';
import { HttpClient } from '@angular/common/http';
import { jsPDF } from 'jspdf'
import html2canvas from 'html2canvas';
import { saveAs } from 'file-saver'

import * as pdfMake from "pdfmake/build/pdfmake";  
import * as pdfFonts from "pdfmake/build/vfs_fonts";  
import { NewStepDialogComponent } from './new-step-dialog/new-step-dialog.component';
import { asBlock, asListItems, escapeHtml, uniqueTitle, wrapCountry } from './roadmap-html';
import { DiagramImage, roadmapToDocxBlob } from './roadmap-docx';
import { ProfileWizardDialogComponent, ProfileWizardResult } from './profile-wizard-dialog/profile-wizard-dialog.component';
import { addMonths, scheduleSteps } from './schedule';
import { TRANSLATION } from './roadmap-content/step-schedule';
declare var require: any;
const htmlToPdfmake = require("html-to-pdfmake");
(<any>pdfMake).vfs = pdfFonts.pdfMake.vfs;


declare var anime: any;  

interface sourceData {
  opSelector: string;
  text: string;
}

interface milestone {
  name: string;
  text: string;
  date: string;
}

interface stepData extends sourceData {
  dateStart?: Date;
  dateEnd?: Date;
  milestones?: milestone[];
} 

interface dataGrouper {
  group: string;
  options: stepData[];
}

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit{
  title = 'roadmap-generator';
  country= 'Country or Organization Name';

  emptyTemplateLength = 478;

  backgrounds!: sourceData[];
  selectedBackground: any | undefined;
  visionIntro = '';
  visions!: sourceData[];
  selectedVisions: any[] = [];
  currentStates!: sourceData[];
  selectedCurrentState: any | undefined;
  goalsIntro = '';
  goals!: sourceData[];
  selectedGoals: any[] = [];
  clinicalFocusIntro = '';
  clinicalFocus!: sourceData[];
  selectedClinicalFocus: any[] = [];
  stepsIntro = '';
  stepOptions!: dataGrouper[];
  selectedSteps:any[] = [];
  projects!: sourceData[];
  selectedProject: any | undefined;
  closings!: sourceData[];
  selectedClosing: any | undefined;

  roadmap: any = '';
  roadmapStart: Date = new Date(new Date().getFullYear(), 0, 1);;
  roadmapEnd: Date = new Date(new Date().getFullYear(), 11, 31);

  opened: boolean = true;
  // Pace of the plan template the roadmap was created from (1 = typical national durations).
  planPace = 1;
  showDependencies = false;

  today = new Date();
  // Dates given to steps picked from the selector; kept within the roadmap timeframe.
  newStepDates = this.defaultStepDates();

  constructor(readonly snackBar: MatSnackBar, 
              public dialog: MatDialog,
              private http: HttpClient) {}

  ngOnInit(): void {
    this.roadmap =`
      <h1>A SNOMED CT Implementation Roadmap for <span class='country'></span></h1>
      <div class="Background"></div>
      <div class="Vision"></div>
      <div class="Current-eHealth-landscape"></div>
      <div class="Goals"></div>
      <div class="Clinical-focus"></div>
      <div class="Steps"></div>
      <div class="Priorities"></div>
      <div class="Implementation-projects"></div>
      <div class="Closing-remarks"></div>
      `;
    this.backgrounds = backgrounds;
    this.visionIntro = visionIntro;
    this.visions = visions;
    this.currentStates = currentStates;
    this.goalsIntro = goalsIntro;
    this.goals = goals;
    this.clinicalFocusIntro = clinicalFocusIntro;
    this.clinicalFocus = clinicalFocus;
    this.stepsIntro = stepsIntro;
    this.stepOptions = Object.assign([], steps);
    this.projects = projects;
    this.closings = closings;
    this.nameChanged()
  }

  changeVision() {
    setTimeout(() => {
      if (this.selectedVisions.length > 0) {
        let visionsText = `<p>${this.visionIntro}</p><ul>`;
        this.selectedVisions.forEach((vision: any) => {
          visionsText = visionsText + asListItems(vision.text);
        })
        this.replaceSection('Vision', `<h2>Vision</h2>${visionsText}</ul>`);
        this.nameChanged()
      } else {
        this.replaceSection('Vision', '');
      }
    }, 100);
  }

  addCustomVision() {
    this.visions.push({
      opSelector: uniqueTitle("New vision", this.visions.map(v => v.opSelector)),
      text: `<li><mark>[INSTRUCTIONS - replace with vision details]</mark></li>`
    });
    // set selected vision to the last one
    this.selectedVisions.push(this.visions[this.visions.length-1]);
    this.openVisionEditor()
  }

  changeGoals() {
    setTimeout(() => {
      if (this.selectedGoals.length > 0) {
        let goalsText = `<p>${this.goalsIntro}</p><ul>`;
        this.selectedGoals.forEach((goal: any) => {
          goalsText = goalsText + `<li><p><b>${escapeHtml(goal.opSelector)}</b></p><div>${asBlock(goal.text)}</div></li>`;
        })
        this.replaceSection('Goals', `<h2>Goals</h2>${goalsText}</ul>`);
        this.nameChanged()
      } else {
        this.replaceSection('Goals', '');
      }
    }, 100);
  }

  addCustomGoal() {
    this.goals.push({
      opSelector: uniqueTitle("New goal", this.goals.map(g => g.opSelector)),
      text: `<p><mark>[INSTRUCTIONS - replace with goal details]</mark></p>`
    });
    // set selected vision to the last one
    this.selectedGoals.push(this.goals[this.goals.length-1]);
    this.openGoalsEditor()
  }

  changeClinicalFocus() {
    setTimeout(() => {
      if (this.selectedClinicalFocus.length > 0) {
        let focusText = `<p>${this.clinicalFocusIntro}</p><ul>`;
        this.selectedClinicalFocus.forEach((focus: any) => {
          focusText = focusText + `<li><p><b>${escapeHtml(focus.opSelector)}</b></p><div>${asBlock(focus.text)}</div></li>`;
        })
        this.replaceSection('Clinical-focus', `<h2>Clinical focus</h2>${focusText}</ul>`);
        this.nameChanged()
      } else {
        this.replaceSection('Clinical-focus', '');
      }
    }, 100);
  }

  addCustomClinicalFocus() {
    this.clinicalFocus.push({
      opSelector: uniqueTitle("New clinical focus", this.clinicalFocus.map(f => f.opSelector)),
      text: `<p><mark>
        [INSTRUCTIONS - replace with clinical focus details]
        </mark></p>`
      });
    // set selected vision to the last one
    this.selectedClinicalFocus.push(this.clinicalFocus[this.clinicalFocus.length-1]);
    this.openFocusEditor()
  }

  changeSteps(event?: any) {
    if (!event || event.isUserInput) {
      setTimeout(() => {
        const stepsBkp = [...this.selectedSteps];
        this.selectedSteps = [];
        setTimeout(() => {
          this.selectedSteps = stepsBkp;
          if (this.selectedSteps.length > 0) {
            let groups = this.selectedSteps.map( ({group}) => (group))
            let groupsu =  [...new Set(groups)];
            let stepsText = `<p>${this.stepsIntro}</p><ul>`;
            groupsu.forEach( (group:any) => {
              stepsText = stepsText + `<li><h3>${escapeHtml(group)}</h3><ul>`;
              this.selectedSteps.forEach((step: any) => {
                if (step.group == group) {
                  stepsText = stepsText + `<li><p><b>${escapeHtml(step.step.opSelector)}</b>`;
                  if (step.dateStart && step.dateEnd) {
                    stepsText = stepsText + ` (${this.formatDate(step.dateStart)} to ${this.formatDate(step.dateEnd)})`;
                  }
                  stepsText = stepsText + `</p><div>${asBlock(step.step.text)}</div>`;
                  if (step.step.milestones && step.step.milestones.length > 0) {
                    const sortedMilestones = step.step.milestones.sort(function(a:any,b:any){
                      var key1 = a.date;
                      var key2 = b.date;
                      if (key1 < key2) {
                          return -1;
                      } else if (key1 == key2) {
                          return 0;
                      } else {
                          return 1;
                      }
                    });
                    stepsText = stepsText + `<ul>`;
                    sortedMilestones.forEach( (milestone: any) => {
                      stepsText = stepsText + `<li><p>${this.formatDate(milestone.date)} - <b>${escapeHtml(milestone.name)}</b></p><div>${asBlock(milestone.text)}</div></li>`;
                    });
                    stepsText = stepsText + `</ul>`;
                  }
                  stepsText = stepsText + `</li>`;
    
                }
              })
              stepsText = stepsText + `</ul></li>`;
            });
            this.replaceSection('Steps', `<h2>Implementation steps</h2>${stepsText}</ul>`);
            this.nameChanged()
          } else {
            this.replaceSection('Steps', '');
          }
        }, 100);
      }, 100);
    }
  }

  addAllGroup(groupToAdd: string) {
    let stepsToAdd:any[] = [];
    this.stepOptions.forEach(group => {
      if (group.group ==groupToAdd) {
        group.options.forEach(option => {
          const matches = this.selectedSteps.filter(step => step.step.opSelector == option.opSelector);
          if (matches.length == 0) {
            stepsToAdd.push({group: group.group, step: option, ...this.defaultStepDates()});
          }
        });
      }
    });
    const mergeResult = [...this.selectedSteps, ...stepsToAdd];
    this.selectedSteps = mergeResult;
    this.changeSteps();
  }

  addCustom(groupToAdd: string) {
    const dialogRef = this.dialog.open(NewStepDialogComponent, {
      width: '100%',
      height: '90%',
      data: {
        opSelector: uniqueTitle("Custom step for " + groupToAdd, this.allStepTitles()),
        text: '<p><mark>[INSTRUCTIONS - Please customize this sample step description, or replace it with your own]</mark></p>'
      },
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        const otherTitles = this.allStepTitles();
        result.opSelector = uniqueTitle((result.opSelector || '').trim() || 'Custom step', otherTitles);
        this.stepOptions.forEach(group => {
          if (group.group ==groupToAdd) {
            group.options.push(result);
          }
        });
        this.selectedSteps.push({
          group: groupToAdd,
          step: result,
          ...this.defaultStepDates()
        });
        this.changeSteps();
      }
    });
  }


  allStepTitles(): string[] {
    return this.stepOptions.flatMap(group => group.options.map(option => option.opSelector));
  }

  /** Default dates for a newly added step: today if it falls within the roadmap, otherwise the roadmap start. */
  defaultStepDates(): { dateStart: Date, dateEnd: Date } {
    const start = new Date(this.roadmapStart);
    const end = new Date(this.roadmapEnd);
    let dateStart = new Date(this.today.getFullYear(), this.today.getMonth(), this.today.getDate());
    if (dateStart < start || dateStart > end) {
      dateStart = start;
    }
    let dateEnd = new Date(dateStart);
    dateEnd.setMonth(dateEnd.getMonth() + 1);
    if (dateEnd > end) {
      dateEnd = end;
    }
    return { dateStart, dateEnd };
  }

  formatDate(date: any): string {
    const d = new Date(date);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  change(section: string, event: any) {
    if(event.isUserInput) {
      this.updateFromData(section, event.source.value);
    }
  }

  updateFromData(section: string, content: any) {
    if (!content || !content.text || content.text == 'Not applicable') {
      this.replaceSection(section, '');
    } else {
      var re = new RegExp('-', 'g');
      this.replaceSection(section, `<h2>${section.replace(re,' ')}</h2>${asBlock(content.text)}`);
      this.nameChanged()
    }
  }

  nameChanged() {
    this.replaceSection('country', escapeHtml(this.country));
  }

  replaceSection(section: string, newValue: string) {
    const parser = new DOMParser();
    let parsedRoadmap = parser.parseFromString(`<!DOCTYPE html><html><body>${this.roadmap}</body></html>`, "text/html");
    let sectionNodes = parsedRoadmap.querySelectorAll(`.${section}`);
    sectionNodes.forEach(function(sectionNode) {
      sectionNode.innerHTML = newValue;
    });
    let body = parsedRoadmap.querySelector(`body`)?.innerHTML;
    if (body) {
      this.roadmap = body;
    }
    this.animate(section)
  }

  htmlDecode(input: string) {
    var doc = new DOMParser().parseFromString(input, "text/html");
    return doc.documentElement.textContent;
  }

  animate(section: string) {
    // const element = document.querySelectorAll('.'+section)[0];
    // const contentDiv = document.querySelectorAll('.nav-content')[0];
    // // element_to_scroll_to.scrollIntoView();
    // const topPos = element.getBoundingClientRect().top + window.pageYOffset

    // contentDiv.scrollTo({
    //   top: topPos, // scroll so that the element is at the top of the view
    //   behavior: 'smooth' // smooth scroll
    // })

    setTimeout(() => {
      var elements = document.querySelectorAll(`.${section}`);
      
      anime({
        targets: elements,
        backgroundColor: ['#f0fc03'],
        duration: 1500
      });
    }, 200)

    setTimeout(() => {
      var elements = document.querySelectorAll(`.${section}`);
      
      anime({
        targets: elements,
        backgroundColor: ['transparent'],
        duration: 1000
      });
    }, 1200)
  }

  openStepsDialog(): void {
    const dialogRef = this.dialog.open(StepsDatesDialog, {
      width: '80%',
      height: '90%',
      data: {selectedSteps: this.selectedSteps, roadmapStart: this.roadmapStart, roadmapEnd: this.roadmapEnd, pace: this.planPace},
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.selectedSteps = [];
        this.selectedSteps = result.selectedSteps;
        this.roadmapStart = result.roadmapStart;
        this.roadmapEnd = result.roadmapEnd;
        this.newStepDates = this.defaultStepDates();
        this.changeSteps();
      }
    });
  }

  openProfileWizard(): void {
    const dialogRef = this.dialog.open(ProfileWizardDialogComponent, {
      width: '720px',
      maxWidth: '95vw',
      maxHeight: '90vh',
      data: { country: this.country, hasContent: this.roadmap.length >= this.emptyTemplateLength },
      disableClose: true
    });
    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.applyProfile(result);
      }
    });
  }

  /** Fills the roadmap from a plan template and schedules its steps. */
  applyProfile(result: ProfileWizardResult) {
    const plan = result.plan;
    const byTitle = (options: sourceData[], title: string) => options.find(option => option.opSelector === title);

    this.country = result.country?.trim() || this.country;
    this.planPace = plan.pace;
    this.roadmapStart = result.start;
    const end = addMonths(result.start, plan.durationMonths);
    end.setDate(end.getDate() - 1);
    this.roadmapEnd = end;
    this.newStepDates = this.defaultStepDates();

    this.selectedBackground = byTitle(this.backgrounds, plan.background);
    this.updateFromData('Background', this.selectedBackground);
    this.selectedVisions = plan.visions.map(title => byTitle(this.visions, title)).filter(Boolean);
    this.changeVision();
    this.selectedCurrentState = this.currentStates[0];
    this.updateFromData('Current-eHealth-landscape', this.selectedCurrentState);
    this.selectedGoals = plan.goals.map(title => byTitle(this.goals, title)).filter(Boolean);
    this.changeGoals();
    this.selectedClinicalFocus = [...this.clinicalFocus];
    this.changeClinicalFocus();

    const titles = result.translation ? [...plan.steps, TRANSLATION] : [...plan.steps];
    const schedule = scheduleSteps(titles, this.roadmapStart, this.roadmapEnd, plan.pace);
    const groupOrder = this.stepOptions.map(group => group.group);
    const selected: any[] = [];
    schedule.forEach(scheduled => {
      this.stepOptions.forEach(group => {
        const option = group.options.find(o => o.opSelector === scheduled.title);
        if (option) {
          selected.push({ group: group.group, step: option, dateStart: scheduled.dateStart, dateEnd: scheduled.dateEnd });
        }
      });
    });
    selected.sort((a, b) => groupOrder.indexOf(a.group) - groupOrder.indexOf(b.group) || a.dateStart - b.dateStart);
    this.selectedSteps = selected;
    this.changeSteps();

    this.selectedProject = this.projects[0];
    this.updateFromData('Implementation-projects', this.selectedProject);
    this.selectedClosing = byTitle(this.closings, plan.closing);
    this.updateFromData('Closing-remarks', this.selectedClosing);
    this.nameChanged();
    this.snackBar.open(`Roadmap created from "${plan.title}". Review the highlighted instructions and adjust it to your context.`, 'Close', { duration: 8000 });
  }

  openTimelineDialog(): void {
    const sortedSteps = this.selectedSteps.sort(function(a,b){
      var key1 = new Date(a.dateEnd);
      var key2 = new Date(b.dateEnd);
      if (key1 < key2) {
          return -1;
      } else if (key1 == key2) {
          return 0;
      } else {
          return 1;
      }
    });
    const dialogRef = this.dialog.open(TimelineDialog, {
      width: '60%',
      height: '90%',
      data: {
        country: this.country,
        selectedSteps: this.selectedSteps, 
        roadmapStart: this.roadmapStart, 
        roadmapEnd: this.roadmapEnd
      },
    });

    dialogRef.afterClosed().subscribe(result => {
    });
  }

  openGanttDialog(): void {
    const dialogRef = this.dialog.open(GanttDialog, {
      width: '100%',
      height: '90%',
      data: {
        country: this.country,
        selectedSteps: this.selectedSteps, 
        roadmapStart: this.dateToTimestamp(this.roadmapStart), 
        roadmapEnd: this.dateToTimestamp(this.roadmapEnd),
        showDependencies: this.showDependencies
      },
    });

    dialogRef.afterClosed().subscribe(result => {
    });
  }

  openBackgroundsEditor(): void {
    const dialogRef = this.dialog.open(EditorSingleDialogComponent, {
      width: '100%',
      height: '90%',
      data: {
        opSelector: "Background",
        text: this.selectedBackground.text
      },
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.selectedBackground.text = wrapCountry(result.text);
        this.updateFromData('Background', this.selectedBackground);
        this.nameChanged();
      }
    });
  }

  openCurrentStateEditor(): void {
    const dialogRef = this.dialog.open(EditorSingleDialogComponent, {
      width: '100%',
      height: '90%',
      data: {
        opSelector: "Current state",
        text: this.selectedCurrentState.text
      },
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.selectedCurrentState.text = wrapCountry(result.text);
        this.updateFromData('Current-eHealth-landscape', this.selectedCurrentState);
        this.nameChanged();
      }
    });
  }

  openProjectsEditor(): void {
    const dialogRef = this.dialog.open(EditorSingleDialogComponent, {
      width: '100%',
      height: '90%',
      data: {
        opSelector: "Projects",
        text: this.selectedProject.text
      },
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.selectedProject.text = wrapCountry(result.text);
        this.updateFromData('Implementation-projects', this.selectedProject);
        this.nameChanged();
      }
    });
  }

  openClosingEditor(): void {
    const dialogRef = this.dialog.open(EditorSingleDialogComponent, {
      width: '100%',
      height: '90%',
      data: {
        opSelector: "Closing remarks",
        text: this.selectedClosing.text
      },
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.selectedClosing.text = wrapCountry(result.text);
        this.updateFromData('Closing-remarks', this.selectedClosing);
        this.nameChanged();
      }
    });
  }

  openVisionEditor(): void {
    const dialogRef = this.dialog.open(EditorListDialogComponent, {
      width: '100%',
      height: '90%',
      data: {
        selectedOptions: this.selectedVisions
      },
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        result.selectedOptions.forEach( (loopVision:any) => {
          loopVision.text = wrapCountry(loopVision.text);
        })

        this.selectedVisions = result.selectedOptions;
        this.changeVision();
        this.nameChanged();
      }
    });
  }

  openGoalsEditor(): void {
    const dialogRef = this.dialog.open(EditorListDialogComponent, {
      width: '100%',
      height: '90%',
      data: {
        selectedOptions: this.selectedGoals
      },
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        result.selectedOptions.forEach( (loopItem:any) => {
          loopItem.text = wrapCountry(loopItem.text);
        })
        this.selectedGoals = result.selectedOptions;
        this.changeGoals();
        this.nameChanged();
      }
    });
  }

  openFocusEditor(): void {
    const dialogRef = this.dialog.open(EditorListDialogComponent, {
      width: '100%',
      height: '90%',
      data: {
        selectedOptions: this.selectedClinicalFocus
      },
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        result.selectedOptions.forEach( (loopItem:any) => {
          loopItem.text = wrapCountry(loopItem.text);
        })
        this.selectedClinicalFocus = result.selectedOptions;
        this.changeClinicalFocus();
        this.nameChanged();
      }
    });
  }

  dateToTimestamp(datep: any) {
    return (Math.floor(datep.getTime() / 1000));
  }

  export() {
    const data = {
      country: this.country,
      roadmapStart: this.roadmapStart,
      roadmapEnd: this.roadmapEnd,
      planPace: this.planPace,
      selectedBackground: this.selectedBackground,
      selectedVisions: this.selectedVisions,
      selectedCurrentState: this.selectedCurrentState,
      selectedGoals: this.selectedGoals,
      selectedClinicalFocus: this.selectedClinicalFocus,
      selectedSteps: this.selectedSteps,
      selectedProject: this.selectedProject,
      selectedClosing: this.selectedClosing
    }
    this.downloadJson(data);
  }

  downloadJson(myJson: object){
    var sJson = JSON.stringify(myJson);
    var element = document.createElement('a');
    element.setAttribute('href', "data:text/json;charset=UTF-8," + encodeURIComponent(sJson));
    element.setAttribute('download', "roadmap.json");
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click(); // simulate click
    document.body.removeChild(element);
  }

  exporting = false;

  /** Renders the Gantt chart and the timeline shown below the roadmap as images for the exports. */
  async captureDiagrams(): Promise<DiagramImage[]> {
    const targets = [
      { title: 'Gantt chart', selector: '#gantt app-gantt-chart' },
      { title: 'Timeline', selector: '#timeline app-timeline-chart' },
    ];
    const images: DiagramImage[] = [];
    for (const target of targets) {
      const element = document.querySelector(target.selector) as HTMLElement | null;
      if (!element) {
        continue;
      }
      const canvas = await html2canvas(element, { backgroundColor: '#ffffff', scale: 2, logging: false });
      images.push({ title: target.title, dataUrl: canvas.toDataURL('image/png'), width: canvas.width / 2, height: canvas.height / 2 });
    }
    return images;
  }

  private async runExport(task: () => Promise<void>) {
    if (this.exporting) {
      return;
    }
    this.exporting = true;
    const notice = this.snackBar.open('Preparing export…');
    try {
      await task();
    } catch (error) {
      console.error(error);
      this.snackBar.open('The export failed. Please try again.', 'Close', { duration: 5000 });
      return;
    } finally {
      this.exporting = false;
    }
    notice.dismiss();
  }

  downloadWord() {
    this.runExport(async () => {
      const diagrams = await this.captureDiagrams();
      const blob = await roadmapToDocxBlob(this.roadmap, diagrams);
      saveAs(blob, 'roadmap.docx');
    });
  }

  savePdf() {
    this.runExport(async () => {
      const diagrams = await this.captureDiagrams();
      const content: any[] = htmlToPdfmake(`<html><body>${this.roadmap}</body></html>`);
      diagrams.forEach(diagram => {
        const landscape = diagram.width > diagram.height;
        content.push(
          { text: diagram.title, fontSize: 22, bold: true, marginBottom: 10, pageBreak: 'before', pageOrientation: landscape ? 'landscape' : 'portrait' },
          { image: diagram.dataUrl, fit: landscape ? [760, 470] : [515, 720], alignment: 'center' }
        );
      });
      await new Promise<void>(resolve => pdfMake.createPdf({ content, pageSize: 'A4' } as any).download('roadmap.pdf', () => resolve()));
    });
  }

  saveGanttPdf() {
    let data = document.getElementById('planning');
    html2canvas(data as any).then(canvas => {
        var imgWidth = 210;
        var pageHeight = 295;
        var imgHeight = canvas.height * imgWidth / canvas.width;
        var heightLeft = imgHeight;
        const contentDataURL = canvas.toDataURL('image/png');
        let pdfData = new jsPDF('p', 'mm', 'a4');
        var position = 0;
        pdfData.addImage(contentDataURL, 'PNG', 0, position, imgWidth, imgHeight)
        heightLeft -= pageHeight;
        while (heightLeft >= 0) {
          position = heightLeft - imgHeight;
          pdfData.addPage();
          pdfData.addImage(contentDataURL, 'PNG', 0, position, imgWidth, imgHeight);
          heightLeft -= pageHeight;
        }
        pdfData.save(`planning.pdf`);
    });
  }

  openGanttAsPng() {
    let data = document.getElementById('gantt');
    html2canvas(data as any).then(canvas => {
        var imgWidth = 210;
        var pageHeight = 295;
        var imgHeight = canvas.height * imgWidth / canvas.width;
        var heightLeft = imgHeight;
        const contentDataURL = canvas.toDataURL('image/png');
        var newTab = window.open('about:blank','Gantt');
        newTab?.document.write("<img src='" + contentDataURL + "' alt='from canvas'/>");
    });
  }

  openTimelineAsPng() {
    let data = document.getElementById('timeline');
    html2canvas(data as any).then(canvas => {
        var imgWidth = 210;
        var pageHeight = 295;
        var imgHeight = canvas.height * imgWidth / canvas.width;
        var heightLeft = imgHeight;
        const contentDataURL = canvas.toDataURL('image/png');
        var newTab = window.open('about:blank','Timeline');
        newTab?.document.write("<img src='" + contentDataURL + "' alt='from canvas'/>");
    });
  }

  clear() {
    location.reload();
    // this.roadmapStart = new Date(),
    // this.roadmapEnd = new Date(),
    // this.selectedBackground = null;
    // this.updateFromData('Background', this.selectedBackground);
    // this.selectedVisions = [];
    // this.changeVision();
    // this.selectedCurrentState = null;
    // this.updateFromData('Current-eHealth-landscape', this.selectedCurrentState);
    // this.selectedGoals = [];
    // this.changeGoals();
    // this.selectedClinicalFocus = [];
    // this.changeClinicalFocus();
    // this.selectedSteps = [];
    // this.stepOptions = Object.assign([], steps);
    // this.changeSteps();
    // this.selectedProject = null;
    // this.updateFromData('Implementation-projects', this.selectedProject);
    // this.selectedClosing = null;
    // this.updateFromData('Closing-remarks', this.selectedClosing);
    // this.country = 'Country Name';
    // this.nameChanged();
  }

  getBackgroundImageUrl() {
    // linear-gradient( rgba(0, 0, 0, 0.2), rgba(0, 0, 0, 0.2)),
    return "url('assets/img/sct-worldwide_1.jpeg')";
  }

  uploadFile(event: any) {
    if (event.target.files.length !== 1) {
      console.error('No file selected');
    } else {
      const reader = new FileReader();
      reader.onloadend = (e) => {
        if (reader.result) {
          try {
            const uploadedVersion = JSON.parse(reader.result.toString());
            this.updateAllFieldsFromData(uploadedVersion);
          } catch (error) {
            console.error(error);
            this.snackBar.open('This file could not be read as a roadmap. Please upload a file downloaded from this tool.', 'Close', { duration: 8000 });
          }
        }
      };
      reader.readAsText(event.target.files[0]);
      // Allow uploading the same file again.
      event.target.value = '';
    }
  }

  private validDate(value: any): Date | null {
    if (value === null || value === undefined || value === '') {
      return null;
    }
    const date = new Date(value);
    return isNaN(date.getTime()) ? null : date;
  }

  /**
   * Loads a saved roadmap. Files from earlier versions are repaired where needed: missing or invalid
   * dates get defaults, duplicate step titles are numbered, and custom steps are added to the selector.
   */
  updateAllFieldsFromData(uploadedVersion: any) {
    const thisYear = new Date().getFullYear();
    this.roadmapStart = this.validDate(uploadedVersion.roadmapStart) || new Date(thisYear, 0, 1);
    this.roadmapEnd = this.validDate(uploadedVersion.roadmapEnd) || new Date(this.roadmapStart.getFullYear(), 11, 31);
    if (this.roadmapEnd < this.roadmapStart) {
      this.roadmapEnd = new Date(this.roadmapStart.getFullYear(), 11, 31);
    }
    this.newStepDates = this.defaultStepDates();
    this.planPace = uploadedVersion.planPace || 1;
    this.selectedBackground = uploadedVersion.selectedBackground;
    this.updateFromData('Background', this.selectedBackground);
    this.selectedVisions = uploadedVersion.selectedVisions || [];
    this.changeVision();
    this.selectedCurrentState = uploadedVersion.selectedCurrentState;
    this.updateFromData('Current-eHealth-landscape', this.selectedCurrentState);
    this.selectedGoals = uploadedVersion.selectedGoals || [];
    this.changeGoals();
    this.selectedClinicalFocus = uploadedVersion.selectedClinicalFocus || [];
    this.changeClinicalFocus();

    const loadedSteps: any[] = (uploadedVersion.selectedSteps || []).filter((loopStep: any) => loopStep && loopStep.step);
    const usedTitles: string[] = [];
    loadedSteps.forEach((loopStep: any) => {
      // Heal dates (string -> date); missing or invalid dates get the default dates for new steps.
      loopStep.dateStart = this.validDate(loopStep.dateStart) || this.newStepDates.dateStart;
      loopStep.dateEnd = this.validDate(loopStep.dateEnd) || this.newStepDates.dateEnd;
      if (loopStep.dateEnd < loopStep.dateStart) {
        loopStep.dateEnd = loopStep.dateStart;
      }
      if (loopStep.step.milestones) {
        loopStep.step.milestones.forEach((loopMilestone: any) => {
          loopMilestone.date = this.validDate(loopMilestone.date) || loopStep.dateStart;
        });
      }
      // Earlier versions allowed several custom steps with the same title.
      loopStep.step.opSelector = uniqueTitle(loopStep.step.opSelector || 'Custom step', usedTitles);
      usedTitles.push(loopStep.step.opSelector);
      this.addToStepOptions(loopStep);
    });

    this.selectedSteps = loadedSteps;
    this.changeSteps();
    
    this.selectedProject = uploadedVersion.selectedProject;
    this.updateFromData('Implementation-projects', this.selectedProject);
    this.selectedClosing = uploadedVersion.selectedClosing;
    this.updateFromData('Closing-remarks', this.selectedClosing);
    this.country = uploadedVersion.country || this.country;
    this.nameChanged();
  }

  /** Makes a loaded custom step available in the steps selector, under its group. */
  private addToStepOptions(loopStep: any) {
    const groupName = loopStep.group || 'Other';
    loopStep.group = groupName;
    let group = this.stepOptions.find(g => g.group === groupName);
    if (!group) {
      group = { group: groupName, options: [] };
      this.stepOptions.push(group);
    }
    if (!group.options.some(option => option.opSelector === loopStep.step.opSelector)) {
      group.options.push(loopStep.step);
    }
  }

  compareOptions(object1: any, object2: any) {
    return object1 && object2 && object1.opSelector == object2.opSelector;
  }

  compareOptionsSteps(object1: any, object2: any) {
    return object1 && object2 && object1.step.opSelector == object2.step.opSelector;
  }

  loadJsonExample(filename: string) {
    this.http.get('assets/examples/'+filename).subscribe(data => {
      this.updateAllFieldsFromData(data);
     });
  }
}

@Component({
  selector: 'app-root-snack',
  templateUrl: 'app-root-snack.html',
  styles: [],
})
export class AppSnackComponent {}
