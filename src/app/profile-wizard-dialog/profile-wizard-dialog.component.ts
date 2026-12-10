import { Component, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { maturities, organizationTypes, PlanTemplate, planTemplates, recommendedPlan } from '../roadmap-content/profiles';
import { addMonths } from '../schedule';

export interface ProfileWizardResult {
  country: string;
  plan: PlanTemplate;
  start: Date;
  translation: boolean;
}

@Component({
  selector: 'app-profile-wizard-dialog',
  templateUrl: './profile-wizard-dialog.component.html',
  styleUrls: ['./profile-wizard-dialog.component.css']
})
export class ProfileWizardDialogComponent {

  organizationTypes = organizationTypes;
  maturities = maturities;
  plans = planTemplates;

  country: string;
  organizationType = organizationTypes[0].id;
  maturity = maturities[0].id;
  planId = recommendedPlan(this.organizationType, this.maturity).id;
  start: Date;
  translation = false;

  constructor(public dialogRef: MatDialogRef<ProfileWizardDialogComponent, ProfileWizardResult>,
              @Inject(MAT_DIALOG_DATA) public data: { country: string, hasContent: boolean }) {
    this.country = data.country;
    const today = new Date();
    // Default to the first day of next month.
    this.start = new Date(today.getFullYear(), today.getMonth() + 1, 1);
  }

  get plan(): PlanTemplate {
    return this.plans.find(plan => plan.id === this.planId) || this.plans[0];
  }

  get recommended(): PlanTemplate {
    return recommendedPlan(this.organizationType, this.maturity);
  }

  get end(): Date {
    const end = addMonths(new Date(this.start), this.plan.durationMonths);
    end.setDate(end.getDate() - 1);
    return end;
  }

  get stepCount(): number {
    return this.plan.steps.length + (this.plan.translationStep && this.translation ? 1 : 0);
  }

  profileChanged() {
    this.planId = this.recommended.id;
  }

  apply() {
    this.dialogRef.close({
      country: this.country,
      plan: this.plan,
      start: new Date(this.start),
      translation: !!this.plan.translationStep && this.translation,
    });
  }
}
