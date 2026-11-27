import React from 'react'
import CreateService from '../_components/CreateService'
import ServiceFormLive from '../_components/live/ServiceFormLive'
import { USE_BACKEND_SERVICES } from "@/lib/flags";

function page() {
  return (
    <div>
      {USE_BACKEND_SERVICES ? <ServiceFormLive /> : <CreateService />}
    </div>
  )
}

export default page
