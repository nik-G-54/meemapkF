import type { Audience, Membership } from './types';

type Choice = { value: Audience; title: string; detail: string; group: string };
export function audienceChoices(membership: Membership): Choice[] {
  const choices: Choice[] = [{value:'organization',title:'Entire organization',detail:'All active members of your organization.',group:''}];
  if(membership.cohort?.trim())choices.push({value:'cohort',title:'My cohort · '+membership.cohort,detail:'Only members in your graduation cohort.',group:membership.cohort});
  if(membership.team?.trim())choices.push({value:'team',title:'My team · '+membership.team,detail:'Only members of your assigned team.',group:membership.team});
  return choices;
}
export function audienceLabel(audience: Audience, group?: string) {
  if(audience==='cohort')return group?'Class of '+group:'Cohort';
  if(audience==='team')return group?'Team · '+group:'Team';
  return 'Organization';
}
