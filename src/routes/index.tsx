import { createFileRoute } from '@tanstack/react-router'
import { DiagnosisApp } from '@/features/diagnosis/DiagnosisApp'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  return <DiagnosisApp />
}
