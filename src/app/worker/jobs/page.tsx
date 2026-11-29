'use client';

import React, { useState } from 'react';
import {
  Briefcase,
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  DollarSign,
  Phone,
  ChevronRight,
  Filter,
} from 'lucide-react';

interface Job {
  id: string;
  title: string;
  client: string;
  phone: string;
  location: string;
  date: string;
  time: string;
  wage: number;
  status: 'Ongoing' | 'Completed' | 'Upcoming';
  scope: string;
}

export default function WorkerJobsPage() {
  const [filter, setFilter] = useState<'All' | 'Ongoing' | 'Completed' | 'Upcoming'>('All');

  const jobs: Job[] = [
    {
      id: 'JOB-8812',
      title: 'Site Work - Block A, Miyapur',
      client: 'Rudra Builders & Infra',
      phone: '+91 98490 29050',
      location: 'Miyapur Metro Station Road, Hyderabad',
      date: '27 Nov 2026',
      time: '9:00 AM - 6:00 PM',
      wage: 1200,
      status: 'Ongoing',
      scope: 'Italian marble bookmatching dry-lay & mortar leveling',
    },
    {
      id: 'JOB-8809',
      title: 'Statuario Marble Flooring',
      client: 'Arvind Villa Project',
      phone: '+91 98290 44556',
      location: 'Jubilee Hills Road #36, Hyderabad',
      date: '25 Nov 2026',
      time: '9:00 AM - 6:00 PM',
      wage: 1500,
      status: 'Completed',
      scope: 'Large slab 8x4 precision cutting & zero-lippage fixing',
    },
    {
      id: 'JOB-8805',
      title: 'Bathroom Wall Tiles & Vanity',
      client: 'Deccan Architecture Studio',
      phone: '+91 94140 11223',
      location: 'Madhapur, Hitech City, Hyderabad',
      date: '22 Nov 2026',
      time: '9:00 AM - 5:00 PM',
      wage: 1100,
      status: 'Completed',
      scope: 'Anti-skid floor and wall tile fixing with epoxy grout',
    },
    {
      id: 'JOB-8820',
      title: 'Black Galaxy Granite Kitchen Platform',
      client: 'Kavitha Residency',
      phone: '+91 98481 99887',
      location: 'Kukatpally Housing Board, Hyderabad',
      date: '30 Nov 2026',
      time: '10:00 AM - 6:00 PM',
      wage: 1400,
      status: 'Upcoming',
      scope: 'Sink cutout and half bullnose edge polishing',
    },
  ];

  const filtered = jobs.filter((j) => filter === 'All' || j.status === filter);

  return (
    <div className="space-y-6">
      {/* Header & Filter */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-100 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg sm:text-xl font-black text-gray-900 tracking-tight flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-brand-600" />
            <span>My Jobs &amp; Assignments</span>
          </h1>
          <p className="text-xs text-gray-500">
            Track ongoing site appointments, client contact details and project locations.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(['All', 'Ongoing', 'Completed', 'Upcoming'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                filter === tab
                  ? 'bg-brand-500 text-white shadow-xs'
                  : 'bg-slate-100 text-gray-600 hover:bg-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Jobs List */}
      <div className="space-y-3.5">
        {filtered.map((job) => (
          <div
            key={job.id}
            className="bg-white rounded-3xl p-5 border border-gray-200/80 shadow-2xs hover:shadow-xs transition space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-brand-600">{job.id}</span>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-black rounded-full uppercase tracking-wider ${
                      job.status === 'Ongoing'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : job.status === 'Completed'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-blue-50 text-blue-700 border border-blue-200'
                    }`}
                  >
                    {job.status}
                  </span>
                </div>
                <h3 className="font-bold text-base text-gray-900 mt-1">{job.title}</h3>
                <p className="text-xs text-gray-500">{job.scope}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={`tel:${job.phone.replace(/\s+/g, '')}`}
                  className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-xl text-xs font-bold border border-blue-200 flex items-center gap-1 transition"
                  title="Call Client"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call</span>
                </a>
                <a
                  href={`https://wa.me/${job.phone.replace(/[^0-9]/g, '')}?text=Hello%20${encodeURIComponent(job.client)},%20I%20am%20calling%20regarding%20job%20${job.id}.`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl text-xs font-bold border border-emerald-200 flex items-center gap-1 transition"
                  title="WhatsApp Client"
                >
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-slate-50 p-3 rounded-2xl text-xs text-gray-600">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                <span>{job.date}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                <span>{job.time}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-brand-500 shrink-0" />
                <span className="truncate">{job.location}</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1 text-xs">
              <span className="text-gray-500">
                Client: <strong className="text-gray-900">{job.client}</strong>
              </span>
              <a
                href={`tel:${job.phone}`}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-gray-800 rounded-xl font-bold transition"
              >
                <Phone className="w-3 h-3 text-emerald-600" />
                <span>Call Contractor</span>
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
