import { Component, OnInit, OnChanges, OnDestroy, Input, ElementRef, NgZone } from '@angular/core';
import { activeDependencies } from '../schedule';
import { GanttDate, GanttGroup, GanttItem, GanttPrintService, GanttViewOptions, GanttViewType } from '@worktile/gantt';

const ROW_HEIGHT = 44;
const HEADER_HEIGHT = 44;
const SCROLLBAR_ALLOWANCE = 20;
const TITLE_COLUMN_WIDTH = 320;

// One color per roadmap step group, used for the bars.
const GROUP_COLORS: { [group: string]: string } = {
  'Plan Adoption': '#1a73b8',
  'Standards and Artifacts': '#2e8b57',
  'Infrastructure': '#c76b00',
  'Capacity Building': '#7b4fa3',
};
const FALLBACK_COLORS = ['#00838f', '#ad1457', '#5d6d7e', '#827717'];

@Component({
  selector: 'app-gantt-chart',
  templateUrl: './gantt-chart.component.html',
  styleUrls: ['./gantt-chart.component.css'],
  providers: [GanttPrintService]
})
export class GanttChartComponent implements OnInit, OnChanges, OnDestroy {

  @Input() selectedSteps: any;
  @Input() roadmapStart: any;
  @Input() roadmapEnd: any;
  @Input() showDependencies = false;

  ganttData: GanttItem[] = [];
  ganttGroups: GanttGroup[] = [];
  viewType: GanttViewType = GanttViewType.month;
  viewOptions: GanttViewOptions = {};
  height = 300;
  ganttStart = 0;
  ganttEnd = 0;
  titleColumnWidth = TITLE_COLUMN_WIDTH;

  private resizeObserver?: ResizeObserver;
  private lastWidth = 0;

  constructor(private printService: GanttPrintService,
              private host: ElementRef<HTMLElement>,
              private zone: NgZone) { }

  ngOnInit(): void {
    this.updateGantt();
    this.resizeObserver = new ResizeObserver(entries => {
      const width = Math.round(entries[0].contentRect.width);
      if (width && Math.abs(width - this.lastWidth) > 10) {
        this.zone.run(() => this.updateView());
      }
    });
    this.resizeObserver.observe(this.host.nativeElement);
  }

  ngOnChanges(): void {
    setTimeout(() => {
      this.updateGantt();
    }, 100);
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
  }

  updateGantt() {
    const groupNames: string[] = [];
    const items: GanttItem[] = [];
    (this.selectedSteps || []).forEach((step: any) => {
      const group = step.group || 'Other';
      if (!groupNames.includes(group)) {
        groupNames.push(group);
      }
      const color = this.colorFor(group, groupNames.indexOf(group));
      let id = `${group}::${step.step.opSelector}`;
      while (items.some(item => item.id === id)) {
        id = `${id}+`;
      }
      const loopItem: GanttItem = {
        id,
        title: step.step.opSelector,
        group_id: group,
        start: this.dateToTimestamp(step.dateStart),
        end: this.dateToTimestamp(step.dateEnd),
        color,
        expandable: false,
        links: [],
        children: []
      };
      (step.step.milestones || []).forEach((loopMilestone: any, index: number) => {
        loopItem.children!.push({
          id: `${loopItem.id}::milestone-${index}`,
          title: `◆ ${loopMilestone.name}`,
          start: this.dateToTimestamp(loopMilestone.date),
          end: this.dateToTimestamp(loopMilestone.date),
          color,
        });
      });
      if (loopItem.children!.length > 0) {
        loopItem.expandable = true;
        loopItem.expanded = true;
      }
      items.push(loopItem);
    });
    // Draw a link from each step to the steps that depend on it.
    const titles = this.showDependencies ? items.map(item => item.title) : [];
    items.forEach(item => {
      activeDependencies(item.title, titles).forEach(dependency => {
        const predecessor = items.find(other => other.title === dependency);
        predecessor?.links?.push(item.id);
      });
    });
    this.ganttGroups = groupNames.map(name => ({ id: name, title: name, expanded: true }));
    this.ganttData = items;
    const rows = this.ganttGroups.length + items.reduce((total, item) => total + 1 + (item.children?.length || 0), 0);
    this.height = HEADER_HEIGHT + Math.max(rows, 1) * ROW_HEIGHT + SCROLLBAR_ALLOWANCE;
    this.updateView();
  }

  /**
   * Picks a scale and a cell width so the whole roadmap timeframe fits the available width,
   * instead of opening on an empty quarter and requiring horizontal scrolling.
   */
  updateView() {
    const start = this.toDate(this.roadmapStart);
    const end = this.toDate(this.roadmapEnd);
    if (!start || !end) {
      return;
    }
    const hostWidth = this.host.nativeElement.getBoundingClientRect().width || 1000;
    this.lastWidth = Math.round(hostWidth);
    const available = Math.max(hostWidth - this.titleColumnWidth - 4, 300);

    // Number of calendar months in the quarter-aligned range shown by the month view.
    const quarterStart = new Date(start.getFullYear(), Math.floor(start.getMonth() / 3) * 3, 1);
    const quarterEndExclusive = new Date(end.getFullYear(), Math.floor(end.getMonth() / 3) * 3 + 3, 1);
    const months = (quarterEndExclusive.getFullYear() - quarterStart.getFullYear()) * 12
      + quarterEndExclusive.getMonth() - quarterStart.getMonth();

    let viewType: GanttViewType;
    let cellWidth: number;
    if (months <= 3) {
      viewType = GanttViewType.week;
      const weeks = Math.ceil((end.getTime() - start.getTime()) / (7 * 24 * 3600 * 1000)) + 2;
      cellWidth = Math.max(Math.floor(available / weeks), 40);
    } else if (months <= 24) {
      viewType = GanttViewType.month;
      cellWidth = Math.max(Math.floor(available / months), 40);
    } else {
      viewType = GanttViewType.quarter;
      const years = end.getFullYear() - start.getFullYear() + 1;
      cellWidth = Math.max(Math.floor(available / (years * 4)), 40);
    }
    const startSeconds = this.dateToTimestamp(start);
    const endSeconds = this.dateToTimestamp(end);
    this.ganttStart = startSeconds;
    this.ganttEnd = endSeconds;
    this.viewType = viewType;
    // min/max stop the chart from growing when the user scrolls to its edges.
    this.viewOptions = { cellWidth, min: new GanttDate(startSeconds), max: new GanttDate(endSeconds) };
  }

  colorFor(group: string, index: number): string {
    return GROUP_COLORS[group] || FALLBACK_COLORS[index % FALLBACK_COLORS.length];
  }

  toDate(value: any): Date | null {
    if (!value) {
      return null;
    }
    if (value instanceof Date) {
      return value;
    }
    // Numbers are timestamps in seconds (as used by ngx-gantt).
    return typeof value === 'number' ? new Date(value * 1000) : new Date(value);
  }

  dateToTimestamp(datep: any) {
    const date = this.toDate(datep);
    return date ? Math.floor(date.getTime() / 1000) : 0;
  }

  print(name: string) {
    this.printService.print(name);
  }

}
