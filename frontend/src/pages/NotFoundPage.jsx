import { Link } from 'react-router'
import { CircleAlert } from 'lucide-react'
import { Button, EmptyState } from '../components/ui'

export default function NotFoundPage() {
  return (
    <EmptyState
      icon={CircleAlert}
      title="This page doesn’t exist"
      text="Check the address, or head back to your projects."
      action={<Link to="/"><Button>Go home</Button></Link>}
    />
  )
}
