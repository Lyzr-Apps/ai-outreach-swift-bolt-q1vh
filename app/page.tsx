'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Progress } from '@/components/ui/progress'
import {
  RiRocketLine,
  RiFileTextLine,
  RiHistoryLine,
  RiSearchLine,
  RiMailLine,
  RiCloseLine,
  RiDeleteBinLine,
  RiSendPlaneLine,
  RiCheckLine,
  RiErrorWarningLine,
  RiUserLine,
  RiBuilding2Line,
  RiCalendarLine,
  RiTimeLine,
  RiArrowRightLine,
  RiArrowDownSLine,
  RiArrowUpSLine,
  RiLoader4Line,
  RiTargetLine,
  RiBarChartLine,
  RiFlashlightLine,
  RiInformationLine,
  RiEyeLine,
} from 'react-icons/ri'

// ─── CONSTANTS ───────────────────────────────────────────────────────

const MANAGER_AGENT_ID = '699471a5fc3d2cbd2f7ec389'
const EMAIL_AGENT_ID = '699471e96546715d70a20ad1'
const STORAGE_KEY = 'abm_campaign_history'

// ─── TYPES ───────────────────────────────────────────────────────────

interface TargetIndustry {
  industry_name: string
  market_size: string
  growth_trend: string
}

interface ICPDefinition {
  target_industries: TargetIndustry[]
  company_size_range: string
  revenue_range: string
  geographic_focus: string
  key_characteristics: string[]
}

interface TargetAccount {
  company_name: string
  industry: string
  company_size: string
  estimated_revenue: string
  fit_score: number
  rationale: string
  key_contacts_titles: string[]
}

interface MarketSignal {
  signal: string
  relevance: string
}

interface ICPResearch {
  icp_definition: ICPDefinition
  target_accounts: TargetAccount[]
  market_signals: MarketSignal[]
}

interface Persona {
  persona_name: string
  job_title: string
  department: string
  seniority_level: string
  pain_points: string[]
  motivations: string[]
  objections: string[]
  preferred_channels: string[]
  decision_criteria: string[]
  value_proposition: string
  messaging_angles: string[]
  recommended_tone: string
  proof_points: string[]
  email_subject_lines: string[]
}

interface PainToFeature {
  pain_point: string
  feature: string
  benefit: string
}

interface MessagingFramework {
  core_value_proposition: string
  differentiators: string[]
  pain_to_feature_mapping: PainToFeature[]
}

interface CampaignOverview {
  campaign_name: string
  duration_days: number
  channels: string[]
  total_touchpoints: number
}

interface CadenceItem {
  day: number
  channel: string
  action_type: string
  description: string
  content: {
    subject: string
    body: string
    cta: string
  }
  best_time: string
  notes: string
}

interface FollowUpRule {
  rule_name: string
  trigger: string
  action: string
  timing: string
}

interface KPIBenchmark {
  channel: string
  metric: string
  benchmark: string
}

interface ABTestRecommendation {
  element: string
  variant_a: string
  variant_b: string
  hypothesis: string
}

interface CampaignPlan {
  campaign_overview: CampaignOverview
  daily_cadence: CadenceItem[]
  follow_up_rules: FollowUpRule[]
  kpi_benchmarks: KPIBenchmark[]
  ab_testing_recommendations: ABTestRecommendation[]
}

interface StrategyResponse {
  strategy_summary: string
  icp_research: ICPResearch
  personas: Persona[]
  messaging_framework: MessagingFramework
  campaign_plan: CampaignPlan
}

interface EmailSent {
  recipient_email: string
  subject: string
  status: string
  timestamp: string
}

interface EmailError {
  recipient_email: string
  error_message: string
}

interface EmailResponse {
  delivery_summary: string
  emails_sent: EmailSent[]
  total_sent: number
  total_failed: number
  errors: EmailError[]
}

interface HistoryEntry {
  id: string
  productName: string
  date: string
  strategy: StrategyResponse
  formData: FormData_
}

interface FormData_ {
  productName: string
  productDescription: string
  targetMarket: string
  keyValueProps: string
  avgDealSize: string
  salesCycleLength: string
}

type ScreenType = 'builder' | 'review' | 'history'

// ─── HELPERS ─────────────────────────────────────────────────────────

function safeArray<T>(val: unknown): T[] {
  return Array.isArray(val) ? (val as T[]) : []
}

function safeString(val: unknown, fallback = ''): string {
  return typeof val === 'string' ? val : fallback
}

function safeNumber(val: unknown, fallback = 0): number {
  return typeof val === 'number' ? val : fallback
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-foreground">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1 text-foreground">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2 text-foreground">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm text-muted-foreground">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm text-muted-foreground">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm text-muted-foreground">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold text-foreground">{part}</strong> : part
  )
}

// ─── SAMPLE DATA ─────────────────────────────────────────────────────

const SAMPLE_FORM: FormData_ = {
  productName: 'DataSync Pro',
  productDescription: 'Enterprise data integration platform that connects disparate data sources in real-time, enabling seamless ETL workflows and data governance at scale.',
  targetMarket: 'Mid-market and enterprise B2B SaaS companies with 200-5000 employees in North America',
  keyValueProps: '80% faster data pipeline setup, real-time sync across 200+ connectors, SOC2 compliant, no-code interface for business users',
  avgDealSize: '$45,000 ARR',
  salesCycleLength: '3-6 months',
}

const SAMPLE_STRATEGY: StrategyResponse = {
  strategy_summary: 'A comprehensive ABM strategy targeting mid-market data teams at B2B SaaS companies, focusing on VP/Director-level decision makers experiencing data silos and slow ETL processes. The campaign leverages a multi-channel approach across email, LinkedIn, and webinars over a 21-day cadence with personalized pain-point messaging.',
  icp_research: {
    icp_definition: {
      target_industries: [
        { industry_name: 'B2B SaaS', market_size: '$195B', growth_trend: '18% YoY' },
        { industry_name: 'FinTech', market_size: '$310B', growth_trend: '25% YoY' },
        { industry_name: 'HealthTech', market_size: '$150B', growth_trend: '22% YoY' },
      ],
      company_size_range: '200-5000 employees',
      revenue_range: '$20M - $500M ARR',
      geographic_focus: 'North America (US & Canada)',
      key_characteristics: [
        'Uses multiple SaaS tools generating data silos',
        'Has a dedicated data or analytics team',
        'Experienced rapid growth in last 2 years',
        'Currently using legacy ETL or manual data processes',
        'SOC2 or HIPAA compliance requirements',
      ],
    },
    target_accounts: [
      {
        company_name: 'Acme Analytics',
        industry: 'B2B SaaS',
        company_size: '450 employees',
        estimated_revenue: '$65M ARR',
        fit_score: 92,
        rationale: 'Rapid growth, known data infrastructure challenges, recently hired VP Data Engineering',
        key_contacts_titles: ['VP Data Engineering', 'CTO', 'Director of Analytics'],
      },
      {
        company_name: 'FinFlow Systems',
        industry: 'FinTech',
        company_size: '800 employees',
        estimated_revenue: '$120M ARR',
        fit_score: 87,
        rationale: 'Multiple data sources from acquisitions, compliance-heavy, evaluating data platforms',
        key_contacts_titles: ['Chief Data Officer', 'VP Engineering', 'Head of Compliance'],
      },
      {
        company_name: 'MedConnect',
        industry: 'HealthTech',
        company_size: '320 employees',
        estimated_revenue: '$40M ARR',
        fit_score: 78,
        rationale: 'HIPAA compliance needs, patient data integration challenges, growing analytics team',
        key_contacts_titles: ['VP Technology', 'Director of Data', 'CISO'],
      },
      {
        company_name: 'CloudRetail',
        industry: 'B2B SaaS',
        company_size: '1200 employees',
        estimated_revenue: '$200M ARR',
        fit_score: 65,
        rationale: 'Large data footprint but may have existing enterprise solution in place',
        key_contacts_titles: ['VP Platform', 'Director of Engineering', 'Data Architect'],
      },
    ],
    market_signals: [
      { signal: 'Increased job postings for Data Engineers', relevance: 'High - indicates growing data infrastructure needs' },
      { signal: 'Recent Series B/C funding rounds', relevance: 'High - budget available for infrastructure investments' },
      { signal: 'Migration to cloud-native architecture', relevance: 'Medium - creates integration complexity' },
    ],
  },
  personas: [
    {
      persona_name: 'Data-Driven Diana',
      job_title: 'VP of Data Engineering',
      department: 'Engineering / Data',
      seniority_level: 'VP',
      pain_points: [
        'Spending 60% of team time on data pipeline maintenance',
        'Data quality issues causing downstream analytics errors',
        'Cannot scale current ETL infrastructure with company growth',
      ],
      motivations: [
        'Reduce operational overhead on data team',
        'Deliver real-time data to business stakeholders',
        'Build a modern, scalable data stack',
      ],
      objections: [
        'We already have an in-house ETL solution',
        'Concerned about migration complexity',
        'Need to prove ROI before committing budget',
      ],
      preferred_channels: ['Email', 'LinkedIn', 'Technical Webinars'],
      decision_criteria: ['Scalability', 'Ease of migration', 'Connector coverage', 'Security certifications'],
      value_proposition: 'DataSync Pro reduces pipeline maintenance by 80%, freeing your data team to focus on analytics and insights rather than plumbing.',
      messaging_angles: [
        'Time savings: from weeks to hours for new pipelines',
        'Reliability: 99.9% uptime SLA with automatic failover',
        'Security: SOC2 Type II certified out of the box',
      ],
      recommended_tone: 'Technical and direct',
      proof_points: [
        'Acme Corp reduced pipeline setup from 3 weeks to 2 days',
        '200+ pre-built connectors with guaranteed schema mapping',
        'Zero data loss guarantee with automatic retry logic',
      ],
      email_subject_lines: [
        'Your data team deserves better than pipeline babysitting',
        'How Acme Corp cut ETL overhead by 80%',
        'Real-time data sync without the engineering tax',
      ],
    },
    {
      persona_name: 'Strategic Steve',
      job_title: 'CTO',
      department: 'Technology',
      seniority_level: 'C-Suite',
      pain_points: [
        'Data infrastructure costs growing faster than revenue',
        'Lack of real-time data slowing product decisions',
        'Compliance risks from fragmented data systems',
      ],
      motivations: [
        'Reduce total cost of data ownership',
        'Enable data-driven product decisions',
        'Consolidate and simplify the tech stack',
      ],
      objections: [
        'How does this fit with our existing cloud provider?',
        'What is the total cost of ownership vs. build?',
        'Can we start with a pilot before full rollout?',
      ],
      preferred_channels: ['Email', 'Executive Briefings', 'Peer Referrals'],
      decision_criteria: ['ROI', 'Vendor reliability', 'Strategic fit', 'Implementation timeline'],
      value_proposition: 'DataSync Pro consolidates your data infrastructure, reducing costs by 40% while enabling real-time insights across every team.',
      messaging_angles: [
        'Cost efficiency: replace 3-5 tools with one platform',
        'Strategic value: unlock data as a competitive advantage',
        'Risk reduction: built-in compliance and governance',
      ],
      recommended_tone: 'Strategic and business-oriented',
      proof_points: [
        '40% reduction in data infrastructure costs at FinFlow',
        'SOC2 + HIPAA compliant from day one',
        '90-day implementation with dedicated success team',
      ],
      email_subject_lines: [
        'The hidden cost of fragmented data infrastructure',
        'How CTOs are cutting data costs by 40%',
        'A 90-day path to unified data',
      ],
    },
  ],
  messaging_framework: {
    core_value_proposition: 'DataSync Pro eliminates data silos and pipeline maintenance, giving your team real-time access to unified data across 200+ sources - with enterprise security built in.',
    differentiators: [
      'No-code interface accessible to business users',
      '200+ pre-built connectors with automatic schema mapping',
      'Real-time sync with sub-second latency',
      'SOC2 Type II and HIPAA certified',
      'Zero data loss guarantee',
    ],
    pain_to_feature_mapping: [
      { pain_point: 'Too much time on pipeline maintenance', feature: 'Automated pipeline orchestration', benefit: '80% reduction in data team operational work' },
      { pain_point: 'Data silos across tools', feature: '200+ native connectors', benefit: 'Unified data access across all business systems' },
      { pain_point: 'Compliance and security risks', feature: 'Built-in governance and SOC2 compliance', benefit: 'Automated compliance with zero additional effort' },
    ],
  },
  campaign_plan: {
    campaign_overview: {
      campaign_name: 'DataSync Pro - Q1 ABM Blitz',
      duration_days: 21,
      channels: ['Email', 'LinkedIn', 'Webinar', 'Direct Mail'],
      total_touchpoints: 12,
    },
    daily_cadence: [
      {
        day: 1,
        channel: 'Email',
        action_type: 'Introduction',
        description: 'Initial outreach with pain-point hook',
        content: {
          subject: 'Your data team deserves better than pipeline babysitting',
          body: 'Hi {{first_name}},\n\nI noticed {{company}} recently posted for senior data engineers - a sign your team is scaling fast. When data teams grow, pipeline maintenance often becomes the bottleneck.\n\nAt DataSync Pro, we help teams like yours eliminate 80% of pipeline overhead with automated, real-time data sync across 200+ sources.\n\nWould you be open to a 15-minute look at how Acme Corp made this shift?\n\nBest,\n{{sender_name}}',
          cta: 'Book a 15-min demo',
        },
        best_time: '9:00 AM local',
        notes: 'Personalize with recent company news or job postings',
      },
      {
        day: 3,
        channel: 'LinkedIn',
        action_type: 'Connection Request',
        description: 'Connect with personalized note referencing email',
        content: {
          subject: 'LinkedIn Connection',
          body: 'Hi {{first_name}}, I sent you a note about data pipeline automation - would love to connect and share some insights from working with teams like {{company}}.',
          cta: 'Accept connection',
        },
        best_time: '11:00 AM local',
        notes: 'Reference specific pain point from research',
      },
      {
        day: 5,
        channel: 'Email',
        action_type: 'Value-Add',
        description: 'Share case study relevant to their industry',
        content: {
          subject: 'How {{industry}} teams cut ETL costs by 40%',
          body: 'Hi {{first_name}},\n\nI wanted to share a quick case study from a {{industry}} company similar to {{company}}.\n\nThey were spending $250K/year maintaining custom data pipelines. After switching to DataSync Pro, they cut that by 40% and got real-time sync as a bonus.\n\nHere is the 2-minute read: [case study link]\n\nHappy to discuss how this could apply to {{company}}.\n\nBest,\n{{sender_name}}',
          cta: 'Read the case study',
        },
        best_time: '10:00 AM local',
        notes: 'Use industry-specific case study',
      },
      {
        day: 8,
        channel: 'Email',
        action_type: 'Webinar Invite',
        description: 'Invite to upcoming data integration webinar',
        content: {
          subject: 'Live demo: Real-time data sync in action',
          body: 'Hi {{first_name}},\n\nWe are hosting a live technical demo next Thursday showing how DataSync Pro handles real-time sync across 200+ data sources.\n\nTopics include:\n- Zero-downtime migration strategies\n- Automated schema mapping\n- Built-in compliance workflows\n\nWould this be relevant for your team at {{company}}?\n\n[Register here]\n\nBest,\n{{sender_name}}',
          cta: 'Register for the webinar',
        },
        best_time: '2:00 PM local',
        notes: 'Segment by technical vs. business persona',
      },
      {
        day: 14,
        channel: 'Email',
        action_type: 'Follow-Up',
        description: 'Final value-based follow-up',
        content: {
          subject: 'Quick question about {{company}} data stack',
          body: 'Hi {{first_name}},\n\nI have been reaching out about DataSync Pro and wanted to ask directly: is simplifying your data pipeline infrastructure a priority this quarter?\n\nIf so, I would love to set up a quick technical review of your current setup and show where DataSync Pro could save your team time.\n\nIf the timing is not right, no worries - happy to reconnect later.\n\nBest,\n{{sender_name}}',
          cta: 'Schedule a technical review',
        },
        best_time: '9:30 AM local',
        notes: 'Be respectful of no-response - offer easy opt-out',
      },
    ],
    follow_up_rules: [
      { rule_name: 'Email Open - No Reply', trigger: 'Email opened 2+ times but no reply', action: 'Send LinkedIn message', timing: '48 hours after last open' },
      { rule_name: 'Link Click', trigger: 'Case study or demo link clicked', action: 'Send personalized follow-up with meeting link', timing: 'Same day' },
      { rule_name: 'Webinar Registration', trigger: 'Registered for webinar', action: 'Send pre-webinar prep email with agenda', timing: '24 hours before event' },
      { rule_name: 'No Engagement', trigger: 'No opens or clicks after 3 emails', action: 'Move to nurture sequence', timing: 'After day 14' },
    ],
    kpi_benchmarks: [
      { channel: 'Email', metric: 'Open Rate', benchmark: '35-45%' },
      { channel: 'Email', metric: 'Reply Rate', benchmark: '8-12%' },
      { channel: 'LinkedIn', metric: 'Connection Accept Rate', benchmark: '25-35%' },
      { channel: 'Webinar', metric: 'Registration Rate', benchmark: '15-20%' },
      { channel: 'Overall', metric: 'Meeting Booked Rate', benchmark: '5-8%' },
    ],
    ab_testing_recommendations: [
      { element: 'Email Subject Line', variant_a: 'Pain-point focused subject', variant_b: 'Results-focused subject', hypothesis: 'Pain-point subjects drive higher open rates for technical personas' },
      { element: 'CTA Style', variant_a: 'Soft CTA (learn more)', variant_b: 'Direct CTA (book a demo)', hypothesis: 'Direct CTAs convert better for VP+ seniority targets' },
      { element: 'Email Length', variant_a: 'Short (under 100 words)', variant_b: 'Detailed (200+ words with data)', hypothesis: 'Shorter emails get more replies but longer emails generate more qualified leads' },
    ],
  },
}

// ─── LOADING PHASES ──────────────────────────────────────────────────

const LOADING_PHASES = [
  'Researching ICP & target accounts...',
  'Building buyer personas...',
  'Crafting personalized messaging...',
  'Designing campaign cadence...',
]

// ─── SUB-COMPONENTS ──────────────────────────────────────────────────

function FitScoreBar({ score }: { score: number }) {
  const s = safeNumber(score, 0)
  const color = s >= 80 ? 'bg-green-500' : s >= 60 ? 'bg-yellow-500' : 'bg-red-500'
  return (
    <div className="flex items-center gap-2">
      <div className="w-20 h-2 bg-muted rounded-none overflow-hidden">
        <div className={cn('h-full rounded-none', color)} style={{ width: `${Math.min(s, 100)}%` }} />
      </div>
      <span className="text-xs font-mono text-foreground">{s}</span>
    </div>
  )
}

function ChipList({ items, variant = 'outline' }: { items: string[]; variant?: 'default' | 'secondary' | 'outline' }) {
  const safe = safeArray<string>(items)
  if (safe.length === 0) return null
  return (
    <div className="flex flex-wrap gap-1">
      {safe.map((item, i) => (
        <Badge key={i} variant={variant} className="rounded-none text-xs">{safeString(item)}</Badge>
      ))}
    </div>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground mb-1">{children}</p>
}

function EmailChipInput({
  recipients,
  onAdd,
  onRemove,
}: {
  recipients: string[]
  onAdd: (email: string) => void
  onRemove: (index: number) => void
}) {
  const [inputVal, setInputVal] = useState('')
  const [error, setError] = useState('')

  const handleAdd = () => {
    const trimmed = inputVal.trim()
    if (!trimmed) return
    if (!isValidEmail(trimmed)) {
      setError('Invalid email format')
      return
    }
    if (recipients.includes(trimmed)) {
      setError('Email already added')
      return
    }
    onAdd(trimmed)
    setInputVal('')
    setError('')
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      handleAdd()
    }
    if (e.key === 'Backspace' && !inputVal && recipients.length > 0) {
      onRemove(recipients.length - 1)
    }
  }

  return (
    <div>
      <div className="border-2 border-border bg-input rounded-none p-2 min-h-[44px] flex flex-wrap gap-1 items-center">
        {recipients.map((email, i) => (
          <span key={i} className="inline-flex items-center gap-1 bg-primary/20 text-primary text-xs px-2 py-1 rounded-none border border-primary/40">
            {email}
            <button type="button" onClick={() => onRemove(i)} className="hover:text-foreground"><RiCloseLine className="w-3 h-3" /></button>
          </span>
        ))}
        <input
          type="email"
          placeholder={recipients.length === 0 ? 'Type email and press Enter...' : ''}
          value={inputVal}
          onChange={(e) => { setInputVal(e.target.value); setError('') }}
          onKeyDown={handleKeyDown}
          onBlur={handleAdd}
          className="flex-1 min-w-[160px] bg-transparent text-foreground text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>
      {error && <p className="text-red-400 text-xs mt-1">{error}</p>}
    </div>
  )
}

function ExpandableContent({ content }: { content: { subject: string; body: string; cta: string } }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <div>
      <button type="button" onClick={() => setExpanded(!expanded)} className="flex items-center gap-1 text-xs text-primary hover:underline">
        {expanded ? <RiArrowUpSLine className="w-3 h-3" /> : <RiArrowDownSLine className="w-3 h-3" />}
        {expanded ? 'Hide content' : 'Show content'}
      </button>
      {expanded && (
        <div className="mt-2 p-3 border-2 border-border bg-background rounded-none space-y-2">
          <div>
            <SectionLabel>Subject</SectionLabel>
            <p className="text-sm text-foreground">{safeString(content?.subject)}</p>
          </div>
          <div>
            <SectionLabel>Body</SectionLabel>
            <p className="text-xs text-muted-foreground whitespace-pre-wrap">{safeString(content?.body)}</p>
          </div>
          <div>
            <SectionLabel>CTA</SectionLabel>
            <Badge variant="outline" className="rounded-none">{safeString(content?.cta)}</Badge>
          </div>
        </div>
      )}
    </div>
  )
}

function AgentStatusPanel({ activeAgentId, loading }: { activeAgentId: string | null; loading: boolean }) {
  const agents = [
    { id: MANAGER_AGENT_ID, name: 'ABM Strategy Orchestrator', purpose: 'Coordinates ICP research, persona building, and campaign design' },
    { id: EMAIL_AGENT_ID, name: 'Email Delivery Agent', purpose: 'Sends outreach emails via Gmail' },
  ]
  return (
    <div className="border-2 border-border bg-card rounded-none p-4">
      <SectionLabel>Agent Status</SectionLabel>
      <div className="space-y-2 mt-2">
        {agents.map((agent) => (
          <div key={agent.id} className="flex items-center gap-2">
            <div className={cn('w-2 h-2 rounded-none', loading && activeAgentId === agent.id ? 'bg-green-400 animate-pulse' : 'bg-muted-foreground/30')} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-foreground truncate">{agent.name}</p>
              <p className="text-[10px] text-muted-foreground truncate">{agent.purpose}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── MAIN PAGE COMPONENT ─────────────────────────────────────────────

export default function Page() {
  // Navigation
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('builder')

  // Form
  const [formData, setFormData] = useState<FormData_>({
    productName: '',
    productDescription: '',
    targetMarket: '',
    keyValueProps: '',
    avgDealSize: '',
    salesCycleLength: '',
  })

  // Strategy
  const [strategy, setStrategy] = useState<StrategyResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadingPhase, setLoadingPhase] = useState('')
  const [loadingProgress, setLoadingProgress] = useState(0)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  // Review tabs
  const [activeTab, setActiveTab] = useState('icp')

  // Email tab
  const [selectedCadenceIdx, setSelectedCadenceIdx] = useState<string>('')
  const [emailRecipients, setEmailRecipients] = useState<string[]>([])
  const [emailSubject, setEmailSubject] = useState('')
  const [emailBody, setEmailBody] = useState('')
  const [emailSending, setEmailSending] = useState(false)
  const [emailResult, setEmailResult] = useState<EmailResponse | null>(null)
  const [emailStatusMsg, setEmailStatusMsg] = useState('')

  // History
  const [campaignHistory, setCampaignHistory] = useState<HistoryEntry[]>([])
  const [historySearch, setHistorySearch] = useState('')

  // Sample data toggle
  const [showSample, setShowSample] = useState(false)

  // Loading phase cycle ref
  const phaseIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Load history from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setCampaignHistory(parsed)
        }
      }
    } catch {
      // ignore
    }
  }, [])

  // Save history to localStorage
  const saveHistory = useCallback((entries: HistoryEntry[]) => {
    setCampaignHistory(entries)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
    } catch {
      // ignore
    }
  }, [])

  // Apply sample data
  useEffect(() => {
    if (showSample) {
      setFormData(SAMPLE_FORM)
      setStrategy(SAMPLE_STRATEGY)
    } else {
      setFormData({ productName: '', productDescription: '', targetMarket: '', keyValueProps: '', avgDealSize: '', salesCycleLength: '' })
      setStrategy(null)
      setEmailResult(null)
      setEmailRecipients([])
      setEmailSubject('')
      setEmailBody('')
      setSelectedCadenceIdx('')
    }
  }, [showSample])

  // Cadence selection sync
  useEffect(() => {
    const cadence = safeArray<CadenceItem>(strategy?.campaign_plan?.daily_cadence)
    const idx = parseInt(selectedCadenceIdx, 10)
    if (!isNaN(idx) && idx >= 0 && idx < cadence.length) {
      const item = cadence[idx]
      setEmailSubject(safeString(item?.content?.subject))
      setEmailBody(safeString(item?.content?.body))
    }
  }, [selectedCadenceIdx, strategy])

  // Generate strategy
  const handleGenerate = async () => {
    if (!formData.productName.trim() || !formData.productDescription.trim() || !formData.targetMarket.trim() || !formData.keyValueProps.trim()) {
      setErrorMessage('Please fill in all required fields.')
      return
    }

    setLoading(true)
    setErrorMessage('')
    setSuccessMessage('')
    setStrategy(null)
    setActiveAgentId(MANAGER_AGENT_ID)
    setLoadingProgress(0)
    setLoadingPhase(LOADING_PHASES[0])

    // Cycle through phases
    let phaseIdx = 0
    phaseIntervalRef.current = setInterval(() => {
      phaseIdx = (phaseIdx + 1) % LOADING_PHASES.length
      setLoadingPhase(LOADING_PHASES[phaseIdx])
      setLoadingProgress((prev) => Math.min(prev + 15, 90))
    }, 4000)

    const message = `Generate a comprehensive ABM (Account-Based Marketing) strategy for the following product:

Product Name: ${formData.productName}
Product Description: ${formData.productDescription}
Target Market: ${formData.targetMarket}
Key Value Propositions: ${formData.keyValueProps}
${formData.avgDealSize ? `Average Deal Size: ${formData.avgDealSize}` : ''}
${formData.salesCycleLength ? `Sales Cycle Length: ${formData.salesCycleLength}` : ''}

Please provide:
1. ICP Research with target industries, accounts, and market signals
2. Detailed buyer personas with pain points, motivations, and messaging
3. Messaging framework with value props and pain-to-feature mapping
4. Multi-channel campaign plan with daily cadence, follow-up rules, KPI benchmarks, and A/B testing recommendations`

    try {
      const result = await callAIAgent(message, MANAGER_AGENT_ID)
      if (phaseIntervalRef.current) clearInterval(phaseIntervalRef.current)
      setLoadingProgress(100)

      if (result?.success) {
        const data = result?.response?.result as StrategyResponse | undefined
        if (data) {
          setStrategy(data)
          setSuccessMessage('ABM strategy generated successfully.')
          setCurrentScreen('review')
          setActiveTab('icp')

          // Save to history
          const entry: HistoryEntry = {
            id: generateId(),
            productName: formData.productName,
            date: new Date().toISOString(),
            strategy: data,
            formData: { ...formData },
          }
          const updated = [entry, ...campaignHistory]
          saveHistory(updated)
        } else {
          setErrorMessage('Strategy generated but response was empty. Please try again.')
        }
      } else {
        setErrorMessage(safeString(result?.error, 'Failed to generate strategy. Please try again.'))
      }
    } catch (err) {
      if (phaseIntervalRef.current) clearInterval(phaseIntervalRef.current)
      setErrorMessage('Network error. Please check your connection and try again.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }

  // Send emails
  const handleSendEmails = async () => {
    if (emailRecipients.length === 0) {
      setEmailStatusMsg('Please add at least one recipient.')
      return
    }
    if (!emailSubject.trim() || !emailBody.trim()) {
      setEmailStatusMsg('Subject and body are required.')
      return
    }

    setEmailSending(true)
    setEmailStatusMsg('')
    setEmailResult(null)
    setActiveAgentId(EMAIL_AGENT_ID)

    const recipientList = emailRecipients.join(', ')
    const message = `Send an email to ${recipientList} with subject: ${emailSubject} and body: ${emailBody}`

    try {
      const result = await callAIAgent(message, EMAIL_AGENT_ID)
      if (result?.success) {
        const data = result?.response?.result as EmailResponse | undefined
        if (data) {
          setEmailResult(data)
          setEmailStatusMsg('Emails processed successfully.')
        } else {
          setEmailStatusMsg('Email request processed but response was empty.')
        }
      } else {
        setEmailStatusMsg(safeString(result?.error, 'Failed to send emails. Please try again.'))
      }
    } catch {
      setEmailStatusMsg('Network error while sending emails.')
    } finally {
      setEmailSending(false)
      setActiveAgentId(null)
    }
  }

  // Load history entry
  const loadHistoryEntry = (entry: HistoryEntry) => {
    setStrategy(entry.strategy)
    setFormData(entry.formData)
    setCurrentScreen('review')
    setActiveTab('icp')
    setEmailResult(null)
    setEmailRecipients([])
    setSelectedCadenceIdx('')
  }

  // Delete history entry
  const deleteHistoryEntry = (id: string) => {
    const updated = campaignHistory.filter((e) => e.id !== id)
    saveHistory(updated)
  }

  // Filtered history
  const filteredHistory = campaignHistory.filter((e) =>
    safeString(e.productName).toLowerCase().includes(historySearch.toLowerCase())
  )

  // ─── RENDER: SIDEBAR ────────────────────────────────────────────────

  const navItems: { key: ScreenType; label: string; icon: React.ReactNode; disabled?: boolean }[] = [
    { key: 'builder', label: 'Strategy Builder', icon: <RiRocketLine className="w-4 h-4" /> },
    { key: 'review', label: 'Strategy Review', icon: <RiFileTextLine className="w-4 h-4" />, disabled: !strategy && !showSample },
    { key: 'history', label: 'Campaign History', icon: <RiHistoryLine className="w-4 h-4" /> },
  ]

  // ─── RENDER: STRATEGY BUILDER ────────────────────────────────────────

  function renderBuilder() {
    return (
      <ScrollArea className="h-full">
        <div className="p-6 max-w-2xl">
          <div className="mb-6">
            <h2 className="text-2xl font-bold uppercase tracking-tight text-foreground">Strategy Builder</h2>
            <p className="text-sm text-muted-foreground mt-1">Define your product and target market to generate a comprehensive ABM strategy.</p>
          </div>

          {errorMessage && (
            <div className="border-2 border-red-500 bg-red-500/10 rounded-none p-3 mb-4 flex items-center gap-2">
              <RiErrorWarningLine className="w-4 h-4 text-red-400 shrink-0" />
              <p className="text-sm text-red-400">{errorMessage}</p>
            </div>
          )}
          {successMessage && (
            <div className="border-2 border-green-500 bg-green-500/10 rounded-none p-3 mb-4 flex items-center gap-2">
              <RiCheckLine className="w-4 h-4 text-green-400 shrink-0" />
              <p className="text-sm text-green-400">{successMessage}</p>
            </div>
          )}

          <Card className="rounded-none border-2 border-border bg-card shadow-none">
            <CardContent className="p-6 space-y-5">
              <div>
                <Label className="text-xs font-bold uppercase tracking-[0.1em] text-muted-foreground">Product / Service Name *</Label>
                <Input
                  className="rounded-none border-2 border-border bg-input mt-1 shadow-none"
                  placeholder="e.g. DataSync Pro"
                  value={formData.productName}
                  onChange={(e) => setFormData((prev) => ({ ...prev, productName: e.target.value }))}
                />
              </div>
              <div>
                <Label className="text-xs font-bold uppercase tracking-[0.1em] text-muted-foreground">Product Description *</Label>
                <Textarea
                  className="rounded-none border-2 border-border bg-input mt-1 shadow-none resize-none"
                  rows={3}
                  placeholder="Describe what your product does and its core capabilities..."
                  value={formData.productDescription}
                  onChange={(e) => setFormData((prev) => ({ ...prev, productDescription: e.target.value }))}
                />
              </div>
              <div>
                <Label className="text-xs font-bold uppercase tracking-[0.1em] text-muted-foreground">Target Market *</Label>
                <Input
                  className="rounded-none border-2 border-border bg-input mt-1 shadow-none"
                  placeholder="e.g. Mid-market B2B SaaS companies, 200-5000 employees"
                  value={formData.targetMarket}
                  onChange={(e) => setFormData((prev) => ({ ...prev, targetMarket: e.target.value }))}
                />
              </div>
              <div>
                <Label className="text-xs font-bold uppercase tracking-[0.1em] text-muted-foreground">Key Value Propositions *</Label>
                <Textarea
                  className="rounded-none border-2 border-border bg-input mt-1 shadow-none resize-none"
                  rows={3}
                  placeholder="List your main value propositions, one per line..."
                  value={formData.keyValueProps}
                  onChange={(e) => setFormData((prev) => ({ ...prev, keyValueProps: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs font-bold uppercase tracking-[0.1em] text-muted-foreground">Average Deal Size</Label>
                  <Input
                    className="rounded-none border-2 border-border bg-input mt-1 shadow-none"
                    placeholder="e.g. $45,000 ARR"
                    value={formData.avgDealSize}
                    onChange={(e) => setFormData((prev) => ({ ...prev, avgDealSize: e.target.value }))}
                  />
                </div>
                <div>
                  <Label className="text-xs font-bold uppercase tracking-[0.1em] text-muted-foreground">Sales Cycle Length</Label>
                  <Select value={formData.salesCycleLength} onValueChange={(val) => setFormData((prev) => ({ ...prev, salesCycleLength: val }))}>
                    <SelectTrigger className="rounded-none border-2 border-border bg-input mt-1 shadow-none">
                      <SelectValue placeholder="Select duration" />
                    </SelectTrigger>
                    <SelectContent className="rounded-none border-2 border-border">
                      <SelectItem value="1-3 months">1-3 months</SelectItem>
                      <SelectItem value="3-6 months">3-6 months</SelectItem>
                      <SelectItem value="6-12 months">6-12 months</SelectItem>
                      <SelectItem value="12+ months">12+ months</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Separator className="my-2" />

              <Button
                className="w-full rounded-none shadow-none uppercase font-bold tracking-wide"
                size="lg"
                disabled={loading || !formData.productName.trim() || !formData.productDescription.trim() || !formData.targetMarket.trim() || !formData.keyValueProps.trim()}
                onClick={handleGenerate}
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <RiLoader4Line className="w-4 h-4 animate-spin" />
                    Generating Strategy...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <RiRocketLine className="w-4 h-4" />
                    Generate ABM Strategy
                  </span>
                )}
              </Button>

              {loading && (
                <div className="space-y-3 mt-4">
                  <Progress value={loadingProgress} className="h-2 rounded-none" />
                  <p className="text-sm text-primary animate-pulse text-center">{loadingPhase}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </ScrollArea>
    )
  }

  // ─── RENDER: ICP & ACCOUNTS TAB ──────────────────────────────────────

  function renderICPTab() {
    const icpDef = strategy?.icp_research?.icp_definition
    const accounts = safeArray<TargetAccount>(strategy?.icp_research?.target_accounts)
    const signals = safeArray<MarketSignal>(strategy?.icp_research?.market_signals)
    const industries = safeArray<TargetIndustry>(icpDef?.target_industries)
    const characteristics = safeArray<string>(icpDef?.key_characteristics)

    return (
      <div className="space-y-6">
        {/* Strategy Summary */}
        <Card className="rounded-none border-2 border-border bg-card shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm uppercase tracking-[0.1em] flex items-center gap-2">
              <RiInformationLine className="w-4 h-4 text-primary" />
              Strategy Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            {renderMarkdown(safeString(strategy?.strategy_summary))}
          </CardContent>
        </Card>

        {/* Messaging Framework */}
        <Card className="rounded-none border-2 border-border bg-card shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm uppercase tracking-[0.1em] flex items-center gap-2">
              <RiFlashlightLine className="w-4 h-4 text-primary" />
              Messaging Framework
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <SectionLabel>Core Value Proposition</SectionLabel>
              <p className="text-sm text-foreground">{safeString(strategy?.messaging_framework?.core_value_proposition)}</p>
            </div>
            <div>
              <SectionLabel>Differentiators</SectionLabel>
              <ul className="space-y-1 mt-1">
                {safeArray<string>(strategy?.messaging_framework?.differentiators).map((d, i) => (
                  <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                    <span className="text-primary mt-0.5">-</span>
                    {safeString(d)}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <SectionLabel>Pain-to-Feature Mapping</SectionLabel>
              <Table className="mt-1">
                <TableHeader>
                  <TableRow className="border-b-2 border-border">
                    <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Pain Point</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Feature</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Benefit</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {safeArray<PainToFeature>(strategy?.messaging_framework?.pain_to_feature_mapping).map((p, i) => (
                    <TableRow key={i} className="border-b border-border/50">
                      <TableCell className="text-sm">{safeString(p?.pain_point)}</TableCell>
                      <TableCell className="text-sm">{safeString(p?.feature)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{safeString(p?.benefit)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* ICP Definition */}
        <Card className="rounded-none border-2 border-border bg-card shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm uppercase tracking-[0.1em] flex items-center gap-2">
              <RiTargetLine className="w-4 h-4 text-primary" />
              ICP Definition
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <SectionLabel>Company Size</SectionLabel>
                <p className="text-sm text-foreground">{safeString(icpDef?.company_size_range, 'N/A')}</p>
              </div>
              <div>
                <SectionLabel>Revenue Range</SectionLabel>
                <p className="text-sm text-foreground">{safeString(icpDef?.revenue_range, 'N/A')}</p>
              </div>
              <div>
                <SectionLabel>Geographic Focus</SectionLabel>
                <p className="text-sm text-foreground">{safeString(icpDef?.geographic_focus, 'N/A')}</p>
              </div>
            </div>

            {industries.length > 0 && (
              <div>
                <SectionLabel>Target Industries</SectionLabel>
                <Table className="mt-1">
                  <TableHeader>
                    <TableRow className="border-b-2 border-border">
                      <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Industry</TableHead>
                      <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Market Size</TableHead>
                      <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Growth Trend</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {industries.map((ind, i) => (
                      <TableRow key={i} className="border-b border-border/50">
                        <TableCell className="text-sm font-medium">{safeString(ind?.industry_name)}</TableCell>
                        <TableCell className="text-sm">{safeString(ind?.market_size)}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{safeString(ind?.growth_trend)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            {characteristics.length > 0 && (
              <div>
                <SectionLabel>Key Characteristics</SectionLabel>
                <ChipList items={characteristics} variant="secondary" />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Target Accounts */}
        <Card className="rounded-none border-2 border-border bg-card shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm uppercase tracking-[0.1em] flex items-center gap-2">
              <RiBuilding2Line className="w-4 h-4 text-primary" />
              Target Accounts ({accounts.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b-2 border-border">
                    <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Company</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Industry</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Size</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Revenue</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Fit Score</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Key Contacts</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {accounts.map((acc, i) => (
                    <TableRow key={i} className="border-b border-border/50 group">
                      <TableCell>
                        <div>
                          <p className="text-sm font-bold text-foreground">{safeString(acc?.company_name)}</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5 max-w-[200px]">{safeString(acc?.rationale)}</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{safeString(acc?.industry)}</TableCell>
                      <TableCell className="text-sm">{safeString(acc?.company_size)}</TableCell>
                      <TableCell className="text-sm">{safeString(acc?.estimated_revenue)}</TableCell>
                      <TableCell><FitScoreBar score={safeNumber(acc?.fit_score)} /></TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1 max-w-[200px]">
                          {safeArray<string>(acc?.key_contacts_titles).map((t, j) => (
                            <Badge key={j} variant="outline" className="rounded-none text-[10px]">{safeString(t)}</Badge>
                          ))}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Market Signals */}
        {signals.length > 0 && (
          <Card className="rounded-none border-2 border-border bg-card shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm uppercase tracking-[0.1em] flex items-center gap-2">
                <RiBarChartLine className="w-4 h-4 text-primary" />
                Market Signals
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {signals.map((sig, i) => (
                  <div key={i} className="flex items-start gap-3 border-b border-border/30 pb-3 last:border-0 last:pb-0">
                    <RiFlashlightLine className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                    <div className="flex-1">
                      <p className="text-sm text-foreground">{safeString(sig?.signal)}</p>
                      <Badge variant="secondary" className="rounded-none text-[10px] mt-1">{safeString(sig?.relevance)}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    )
  }

  // ─── RENDER: PERSONAS TAB ────────────────────────────────────────────

  function renderPersonasTab() {
    const personas = safeArray<Persona>(strategy?.personas)

    if (personas.length === 0) {
      return <p className="text-muted-foreground text-sm">No personas generated yet.</p>
    }

    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {personas.map((persona, i) => (
          <Card key={i} className="rounded-none border-2 border-border bg-card shadow-none">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base text-foreground">{safeString(persona?.persona_name)}</CardTitle>
                  <CardDescription className="text-sm mt-0.5">
                    {safeString(persona?.job_title)} | {safeString(persona?.department)}
                  </CardDescription>
                </div>
                <Badge variant="default" className="rounded-none text-[10px] shrink-0 uppercase">{safeString(persona?.seniority_level)}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <SectionLabel>Pain Points</SectionLabel>
                <ul className="space-y-1 mt-1">
                  {safeArray<string>(persona?.pain_points).map((pp, j) => (
                    <li key={j} className="text-xs text-muted-foreground flex items-start gap-1.5">
                      <span className="text-red-400 mt-px shrink-0">-</span>
                      {safeString(pp)}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <SectionLabel>Motivations</SectionLabel>
                <ul className="space-y-1 mt-1">
                  {safeArray<string>(persona?.motivations).map((m, j) => (
                    <li key={j} className="text-xs text-muted-foreground flex items-start gap-1.5">
                      <span className="text-green-400 mt-px shrink-0">+</span>
                      {safeString(m)}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <SectionLabel>Objections</SectionLabel>
                <ul className="space-y-1 mt-1">
                  {safeArray<string>(persona?.objections).map((o, j) => (
                    <li key={j} className="text-xs text-muted-foreground flex items-start gap-1.5">
                      <span className="text-yellow-400 mt-px shrink-0">?</span>
                      {safeString(o)}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <SectionLabel>Decision Criteria</SectionLabel>
                <ChipList items={safeArray<string>(persona?.decision_criteria)} variant="outline" />
              </div>

              <div>
                <SectionLabel>Preferred Channels</SectionLabel>
                <ChipList items={safeArray<string>(persona?.preferred_channels)} variant="secondary" />
              </div>

              <Separator />

              <div>
                <SectionLabel>Value Proposition</SectionLabel>
                <p className="text-xs text-muted-foreground mt-1">{safeString(persona?.value_proposition)}</p>
              </div>

              <div>
                <SectionLabel>Messaging Angles</SectionLabel>
                <ul className="space-y-1 mt-1">
                  {safeArray<string>(persona?.messaging_angles).map((a, j) => (
                    <li key={j} className="text-xs text-muted-foreground flex items-start gap-1.5">
                      <RiArrowRightLine className="w-3 h-3 text-primary mt-px shrink-0" />
                      {safeString(a)}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex items-center gap-2">
                <SectionLabel>Recommended Tone</SectionLabel>
                <Badge variant="outline" className="rounded-none text-[10px]">{safeString(persona?.recommended_tone)}</Badge>
              </div>

              <div>
                <SectionLabel>Proof Points</SectionLabel>
                <ul className="space-y-1 mt-1">
                  {safeArray<string>(persona?.proof_points).map((pp, j) => (
                    <li key={j} className="text-xs text-muted-foreground flex items-start gap-1.5">
                      <RiCheckLine className="w-3 h-3 text-green-400 mt-px shrink-0" />
                      {safeString(pp)}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <SectionLabel>Suggested Subject Lines</SectionLabel>
                <div className="space-y-1 mt-1">
                  {safeArray<string>(persona?.email_subject_lines).map((sl, j) => (
                    <div key={j} className="text-xs text-foreground bg-background border border-border/50 rounded-none px-2 py-1.5 flex items-center gap-2">
                      <RiMailLine className="w-3 h-3 text-primary shrink-0" />
                      {safeString(sl)}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  // ─── RENDER: CAMPAIGN TAB ────────────────────────────────────────────

  function renderCampaignTab() {
    const overview = strategy?.campaign_plan?.campaign_overview
    const cadence = safeArray<CadenceItem>(strategy?.campaign_plan?.daily_cadence)
    const followUp = safeArray<FollowUpRule>(strategy?.campaign_plan?.follow_up_rules)
    const kpis = safeArray<KPIBenchmark>(strategy?.campaign_plan?.kpi_benchmarks)
    const abTests = safeArray<ABTestRecommendation>(strategy?.campaign_plan?.ab_testing_recommendations)

    return (
      <div className="space-y-6">
        {/* Overview */}
        <Card className="rounded-none border-2 border-border bg-card shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm uppercase tracking-[0.1em] flex items-center gap-2">
              <RiCalendarLine className="w-4 h-4 text-primary" />
              Campaign Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <SectionLabel>Campaign Name</SectionLabel>
                <p className="text-sm font-bold text-foreground">{safeString(overview?.campaign_name, 'N/A')}</p>
              </div>
              <div>
                <SectionLabel>Duration</SectionLabel>
                <p className="text-sm text-foreground">{safeNumber(overview?.duration_days)} days</p>
              </div>
              <div>
                <SectionLabel>Total Touchpoints</SectionLabel>
                <p className="text-sm text-foreground">{safeNumber(overview?.total_touchpoints)}</p>
              </div>
              <div>
                <SectionLabel>Channels</SectionLabel>
                <ChipList items={safeArray<string>(overview?.channels)} variant="secondary" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Daily Cadence */}
        <Card className="rounded-none border-2 border-border bg-card shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm uppercase tracking-[0.1em] flex items-center gap-2">
              <RiTimeLine className="w-4 h-4 text-primary" />
              Daily Cadence ({cadence.length} touchpoints)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {cadence.map((item, i) => (
                <div key={i} className="border-2 border-border/50 rounded-none p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 border-2 border-primary bg-primary/10 flex items-center justify-center shrink-0">
                      <span className="text-sm font-bold text-primary">D{safeNumber(item?.day)}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="default" className="rounded-none text-[10px] uppercase">{safeString(item?.channel)}</Badge>
                        <Badge variant="outline" className="rounded-none text-[10px]">{safeString(item?.action_type)}</Badge>
                        <span className="text-[10px] text-muted-foreground ml-auto">{safeString(item?.best_time)}</span>
                      </div>
                      <p className="text-sm text-foreground mt-1">{safeString(item?.description)}</p>
                    </div>
                  </div>
                  {item?.notes && (
                    <p className="text-[11px] text-muted-foreground mt-1 pl-[52px]">Note: {safeString(item.notes)}</p>
                  )}
                  <div className="pl-[52px] mt-2">
                    <ExpandableContent content={item?.content ?? { subject: '', body: '', cta: '' }} />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Follow-Up Rules */}
        {followUp.length > 0 && (
          <Card className="rounded-none border-2 border-border bg-card shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm uppercase tracking-[0.1em]">Follow-Up Rules</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow className="border-b-2 border-border">
                    <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Rule</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Trigger</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Action</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Timing</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {followUp.map((rule, i) => (
                    <TableRow key={i} className="border-b border-border/50">
                      <TableCell className="text-sm font-medium">{safeString(rule?.rule_name)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{safeString(rule?.trigger)}</TableCell>
                      <TableCell className="text-sm">{safeString(rule?.action)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{safeString(rule?.timing)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {/* KPI Benchmarks */}
        {kpis.length > 0 && (
          <Card className="rounded-none border-2 border-border bg-card shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm uppercase tracking-[0.1em]">KPI Benchmarks</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow className="border-b-2 border-border">
                    <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Channel</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Metric</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Benchmark</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {kpis.map((kpi, i) => (
                    <TableRow key={i} className="border-b border-border/50">
                      <TableCell className="text-sm font-medium">{safeString(kpi?.channel)}</TableCell>
                      <TableCell className="text-sm">{safeString(kpi?.metric)}</TableCell>
                      <TableCell><Badge variant="outline" className="rounded-none">{safeString(kpi?.benchmark)}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {/* A/B Testing Recommendations */}
        {abTests.length > 0 && (
          <Card className="rounded-none border-2 border-border bg-card shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm uppercase tracking-[0.1em]">A/B Testing Recommendations</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow className="border-b-2 border-border">
                    <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Element</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Variant A</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Variant B</TableHead>
                    <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Hypothesis</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {abTests.map((test, i) => (
                    <TableRow key={i} className="border-b border-border/50">
                      <TableCell className="text-sm font-medium">{safeString(test?.element)}</TableCell>
                      <TableCell className="text-sm">{safeString(test?.variant_a)}</TableCell>
                      <TableCell className="text-sm">{safeString(test?.variant_b)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-[250px]">{safeString(test?.hypothesis)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>
    )
  }

  // ─── RENDER: EMAIL TAB ───────────────────────────────────────────────

  function renderEmailTab() {
    const cadence = safeArray<CadenceItem>(strategy?.campaign_plan?.daily_cadence)

    return (
      <div className="space-y-6">
        <Card className="rounded-none border-2 border-border bg-card shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm uppercase tracking-[0.1em] flex items-center gap-2">
              <RiMailLine className="w-4 h-4 text-primary" />
              Send Campaign Emails
            </CardTitle>
            <CardDescription className="text-xs">Select a campaign touchpoint, add recipients, customize, and send.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Cadence Selector */}
            <div>
              <Label className="text-xs font-bold uppercase tracking-[0.1em] text-muted-foreground">Select Campaign Touchpoint</Label>
              <Select value={selectedCadenceIdx} onValueChange={setSelectedCadenceIdx}>
                <SelectTrigger className="rounded-none border-2 border-border bg-input mt-1 shadow-none">
                  <SelectValue placeholder="Choose a cadence item..." />
                </SelectTrigger>
                <SelectContent className="rounded-none border-2 border-border">
                  {cadence.map((item, i) => (
                    <SelectItem key={i} value={String(i)}>
                      Day {safeNumber(item?.day)} - {safeString(item?.channel)} - {safeString(item?.action_type)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Recipients */}
            <div>
              <Label className="text-xs font-bold uppercase tracking-[0.1em] text-muted-foreground">Recipients *</Label>
              <div className="mt-1">
                <EmailChipInput
                  recipients={emailRecipients}
                  onAdd={(email) => setEmailRecipients((prev) => [...prev, email])}
                  onRemove={(idx) => setEmailRecipients((prev) => prev.filter((_, i) => i !== idx))}
                />
              </div>
            </div>

            {/* Subject */}
            <div>
              <Label className="text-xs font-bold uppercase tracking-[0.1em] text-muted-foreground">Subject *</Label>
              <Input
                className="rounded-none border-2 border-border bg-input mt-1 shadow-none"
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                placeholder="Email subject..."
              />
            </div>

            {/* Body */}
            <div>
              <Label className="text-xs font-bold uppercase tracking-[0.1em] text-muted-foreground">Email Body *</Label>
              <Textarea
                className="rounded-none border-2 border-border bg-input mt-1 shadow-none resize-none font-mono text-xs"
                rows={10}
                value={emailBody}
                onChange={(e) => setEmailBody(e.target.value)}
                placeholder="Compose your email..."
              />
            </div>

            {emailStatusMsg && (
              <div className={cn(
                'border-2 rounded-none p-3 flex items-center gap-2',
                emailResult ? 'border-green-500 bg-green-500/10' : 'border-yellow-500 bg-yellow-500/10'
              )}>
                {emailResult ? <RiCheckLine className="w-4 h-4 text-green-400 shrink-0" /> : <RiErrorWarningLine className="w-4 h-4 text-yellow-400 shrink-0" />}
                <p className="text-sm text-foreground">{emailStatusMsg}</p>
              </div>
            )}

            <Button
              className="w-full rounded-none shadow-none uppercase font-bold tracking-wide"
              size="lg"
              disabled={emailSending || emailRecipients.length === 0 || !emailSubject.trim() || !emailBody.trim()}
              onClick={handleSendEmails}
            >
              {emailSending ? (
                <span className="flex items-center gap-2">
                  <RiLoader4Line className="w-4 h-4 animate-spin" />
                  Sending Emails...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <RiSendPlaneLine className="w-4 h-4" />
                  Send Emails ({emailRecipients.length} recipient{emailRecipients.length !== 1 ? 's' : ''})
                </span>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Email Results */}
        {emailResult && (
          <Card className="rounded-none border-2 border-border bg-card shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm uppercase tracking-[0.1em]">Delivery Results</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <SectionLabel>Summary</SectionLabel>
                {renderMarkdown(safeString(emailResult?.delivery_summary))}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="border-2 border-green-500/30 bg-green-500/5 rounded-none p-3 text-center">
                  <p className="text-2xl font-bold text-green-400">{safeNumber(emailResult?.total_sent)}</p>
                  <p className="text-[10px] uppercase tracking-widest text-muted-foreground mt-1">Sent</p>
                </div>
                <div className="border-2 border-red-500/30 bg-red-500/5 rounded-none p-3 text-center">
                  <p className="text-2xl font-bold text-red-400">{safeNumber(emailResult?.total_failed)}</p>
                  <p className="text-[10px] uppercase tracking-widest text-muted-foreground mt-1">Failed</p>
                </div>
              </div>
              {safeArray<EmailSent>(emailResult?.emails_sent).length > 0 && (
                <div>
                  <SectionLabel>Emails Sent</SectionLabel>
                  <Table className="mt-1">
                    <TableHeader>
                      <TableRow className="border-b-2 border-border">
                        <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Recipient</TableHead>
                        <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Subject</TableHead>
                        <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Status</TableHead>
                        <TableHead className="text-[10px] uppercase tracking-widest text-muted-foreground">Timestamp</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {safeArray<EmailSent>(emailResult.emails_sent).map((es, i) => (
                        <TableRow key={i} className="border-b border-border/50">
                          <TableCell className="text-sm">{safeString(es?.recipient_email)}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">{safeString(es?.subject)}</TableCell>
                          <TableCell><Badge variant={safeString(es?.status).toLowerCase() === 'sent' ? 'default' : 'secondary'} className="rounded-none text-[10px]">{safeString(es?.status)}</Badge></TableCell>
                          <TableCell className="text-xs text-muted-foreground">{safeString(es?.timestamp)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
              {safeArray<EmailError>(emailResult?.errors).length > 0 && (
                <div>
                  <SectionLabel>Errors</SectionLabel>
                  <div className="space-y-2 mt-1">
                    {safeArray<EmailError>(emailResult.errors).map((err, i) => (
                      <div key={i} className="border-2 border-red-500/30 bg-red-500/5 rounded-none p-2 flex items-start gap-2">
                        <RiErrorWarningLine className="w-4 h-4 text-red-400 mt-0.5 shrink-0" />
                        <div>
                          <p className="text-xs font-medium text-red-400">{safeString(err?.recipient_email)}</p>
                          <p className="text-xs text-muted-foreground">{safeString(err?.error_message)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    )
  }

  // ─── RENDER: STRATEGY REVIEW ─────────────────────────────────────────

  function renderReview() {
    if (!strategy) {
      return (
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <RiFileTextLine className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground text-sm">No strategy generated yet.</p>
            <Button variant="outline" className="rounded-none mt-3 border-2 shadow-none" onClick={() => setCurrentScreen('builder')}>
              Go to Strategy Builder
            </Button>
          </div>
        </div>
      )
    }

    return (
      <ScrollArea className="h-full">
        <div className="p-6">
          <div className="mb-6">
            <h2 className="text-2xl font-bold uppercase tracking-tight text-foreground">Strategy Review</h2>
            <p className="text-sm text-muted-foreground mt-1">{safeString(formData.productName)} - ABM Strategy</p>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="rounded-none bg-card border-2 border-border w-full justify-start mb-6">
              <TabsTrigger value="icp" className="rounded-none data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs uppercase tracking-wide">
                <RiTargetLine className="w-3 h-3 mr-1.5" />
                ICP & Accounts
              </TabsTrigger>
              <TabsTrigger value="personas" className="rounded-none data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs uppercase tracking-wide">
                <RiUserLine className="w-3 h-3 mr-1.5" />
                Personas
              </TabsTrigger>
              <TabsTrigger value="campaign" className="rounded-none data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs uppercase tracking-wide">
                <RiCalendarLine className="w-3 h-3 mr-1.5" />
                Campaign Plan
              </TabsTrigger>
              <TabsTrigger value="email" className="rounded-none data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs uppercase tracking-wide">
                <RiMailLine className="w-3 h-3 mr-1.5" />
                Send Emails
              </TabsTrigger>
            </TabsList>

            <TabsContent value="icp" className="mt-0">{renderICPTab()}</TabsContent>
            <TabsContent value="personas" className="mt-0">{renderPersonasTab()}</TabsContent>
            <TabsContent value="campaign" className="mt-0">{renderCampaignTab()}</TabsContent>
            <TabsContent value="email" className="mt-0">{renderEmailTab()}</TabsContent>
          </Tabs>
        </div>
      </ScrollArea>
    )
  }

  // ─── RENDER: CAMPAIGN HISTORY ────────────────────────────────────────

  function renderHistory() {
    return (
      <ScrollArea className="h-full">
        <div className="p-6">
          <div className="mb-6">
            <h2 className="text-2xl font-bold uppercase tracking-tight text-foreground">Campaign History</h2>
            <p className="text-sm text-muted-foreground mt-1">Previously generated ABM strategies saved locally.</p>
          </div>

          <div className="mb-4">
            <div className="relative">
              <RiSearchLine className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                className="rounded-none border-2 border-border bg-input pl-9 shadow-none"
                placeholder="Search by product name..."
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
              />
            </div>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="border-2 border-dashed border-border rounded-none p-12 text-center">
              <RiHistoryLine className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground text-sm">
                {campaignHistory.length === 0 ? 'No strategies generated yet. Build your first strategy to see it here.' : 'No results match your search.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredHistory.map((entry) => (
                <Card key={entry.id} className="rounded-none border-2 border-border bg-card shadow-none">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold text-foreground uppercase">{safeString(entry.productName)}</h3>
                        <p className="text-[10px] text-muted-foreground uppercase tracking-wide mt-0.5">
                          {entry.date ? new Date(entry.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Unknown date'}
                        </p>
                        <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
                          {safeString(entry.strategy?.strategy_summary, 'No summary available.').slice(0, 200)}
                          {safeString(entry.strategy?.strategy_summary).length > 200 ? '...' : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-none border-2 shadow-none text-xs"
                          onClick={() => loadHistoryEntry(entry)}
                        >
                          <RiEyeLine className="w-3 h-3 mr-1" />
                          View
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-none border-2 border-red-500/50 text-red-400 hover:bg-red-500/10 shadow-none text-xs"
                          onClick={() => deleteHistoryEntry(entry.id)}
                        >
                          <RiDeleteBinLine className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </ScrollArea>
    )
  }

  // ─── MAIN RENDER ─────────────────────────────────────────────────────

  return (
    <div className="h-screen w-screen flex bg-background text-foreground overflow-hidden">
      {/* Sidebar */}
      <aside className="w-[240px] shrink-0 h-full border-r-2 border-border bg-card flex flex-col">
        {/* Logo */}
        <div className="p-5 border-b-2 border-border">
          <h1 className="text-sm font-bold uppercase tracking-[0.2em] text-foreground">ABM</h1>
          <h1 className="text-sm font-bold uppercase tracking-[0.2em] text-primary">Orchestrator</h1>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4">
          {navItems.map((item) => {
            const isActive = currentScreen === item.key
            const isDisabled = item.disabled
            return (
              <button
                key={item.key}
                type="button"
                disabled={isDisabled}
                onClick={() => !isDisabled && setCurrentScreen(item.key)}
                className={cn(
                  'w-full flex items-center gap-3 px-5 py-3 text-left text-sm transition-colors',
                  isActive ? 'border-l-2 border-primary text-primary bg-primary/5 font-bold' : 'border-l-2 border-transparent',
                  isDisabled ? 'text-muted-foreground/30 cursor-not-allowed' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                )}
              >
                {item.icon}
                <span className="uppercase text-xs tracking-wide">{item.label}</span>
              </button>
            )
          })}
        </nav>

        {/* Sample Toggle */}
        <div className="px-5 py-3 border-t-2 border-border">
          <div className="flex items-center justify-between">
            <Label className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted-foreground">Sample Data</Label>
            <Switch checked={showSample} onCheckedChange={setShowSample} className="scale-90" />
          </div>
        </div>

        {/* Agent Status */}
        <div className="px-4 pb-4">
          <AgentStatusPanel activeAgentId={activeAgentId} loading={loading || emailSending} />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 h-full overflow-hidden">
        {currentScreen === 'builder' && renderBuilder()}
        {currentScreen === 'review' && renderReview()}
        {currentScreen === 'history' && renderHistory()}
      </main>
    </div>
  )
}
