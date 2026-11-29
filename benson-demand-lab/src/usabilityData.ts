export const USABILITY_TRIALS = {
  schemaVersion: 1,
  seed: 20261128,
  evaluatedAt: 'November 28, 2026',
  method: 'Tabular Q-learning with 4,000 training episodes per version, persona and task; 250 held-out evaluations per cell.',
  totalHeldOutSessions: 6000,
  personas: ['First-time staff', 'Dining operator', 'Project analyst'],
  before: {trials: 3000, completionRate: 98.5, medianSteps: 4, meanInvalidActions: 0.29},
  after: {trials: 3000, completionRate: 98.6, medianSteps: 3, meanInvalidActions: 0.24},
  tasks: [
    {name:'Plan and complete a lunch',before:{completionRate:100,medianSteps:4,invalid:0.32},after:{completionRate:100,medianSteps:3,invalid:0.27}},
    {name:'Compare a station result',before:{completionRate:99.7,medianSteps:4,invalid:0.45},after:{completionRate:100,medianSteps:3,invalid:0.22}},
    {name:'Export learning-trial data',before:{completionRate:94.1,medianSteps:2,invalid:0.22},after:{completionRate:94.4,medianSteps:1,invalid:0.29}},
    {name:'Verify sources and limits',before:{completionRate:100,medianSteps:2,invalid:0.16},after:{completionRate:100,medianSteps:2,invalid:0.18}},
  ],
  limits: 'These are simulated navigation agents, not people. They do not measure comprehension, satisfaction, accessibility, or real staff performance.',
} as const;
