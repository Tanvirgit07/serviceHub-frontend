import React from 'react'
import POrderList from './_components/POrderList'
import POrdersLive from './_components/live/POrdersLive'
import { USE_BACKEND_ORDERS } from '@/lib/flags'

function page() {
  return (
    <div>
      {USE_BACKEND_ORDERS ? <POrdersLive /> : <POrderList />}
    </div>
  )
}

export default page
