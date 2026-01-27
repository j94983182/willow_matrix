{/* NEW FLEX-BASED TEAM MEMBERS CARD - PROPER ALIGNMENT */ }
<Card className="bg-card border border-border/10 shadow-sm rounded-2xl overflow-hidden mt-6">
    {/* Header Row */}
    <div className="px-6 py-3 bg-muted/30 border-b border-border/10 dark:border-white/5">
        <div className="flex w-full justify-between items-center gap-6 text-[14px] font-bold text-white uppercase tracking-widest opacity-100">
            <div className="flex-1 text-left min-w-[200px]">Full Name</div>
            <div className="w-[50px] text-left shrink-0">Title</div>
            <div
                className="w-[100px] text-left shrink-0 cursor-pointer hover:text-emerald-400 select-none transition-colors whitespace-nowrap"
                onClick={toggleCustodianView}
                title="Click to toggle custodian view"
            >
                Login ID <span className="text-[10px] opacity-70 ml-1">({getCustodianAbbreviation(custodianView)})</span>
            </div>
            <div className="w-[60px] text-left shrink-0">PIN</div>
            <div className="flex-[2] text-left">Email</div>
            <div className="w-[125px] text-left shrink-0">Phone</div>
            <div className="w-[80px] text-left shrink-0">CRD</div>
            <div className="w-[120px] text-left shrink-0">Tech Stack</div>
            <div className="w-[60px] text-left shrink-0">Calls</div>
            <div className="w-[100px] text-left shrink-0">Tickets</div>
            <div className="w-[50px] shrink-0"></div>
        </div>
    </div>

    {/* Data Rows */}
    <div>
        {teamMembers.filter(m => m.isActive).length === 0 && (
            <div className="px-6 py-12 text-center text-muted-foreground italic">
                No active team members found.
            </div>
        )}

        {teamMembers.filter(m => m.isActive).map((m: any, index: number) => {
            const isEditing = editingRowIndex === index;
            const displayMember = isEditing && editedMembers[index] ? editedMembers[index] : m;

            return (
                <div
                    key={m.id || index}
                    className={cn(
                        "px-6 py-4 hover:bg-accent/50 transition-colors border-b border-border/10 last:border-0",
                        index % 2 === 0 ? "bg-transparent" : "bg-muted/5",
                        !m.isActive && "opacity-40 grayscale-[0.5]"
                    )}
                >
                    <div className="flex w-full justify-between items-center gap-6 text-[15px] font-bold tracking-widest text-muted-foreground capitalize">
                        {/* Full Name */}
                        <div className="flex-1 text-left min-w-[200px]">
                            {isEditing ? (
                                <input
                                    type="text"
                                    value={displayMember.name}
                                    onChange={(e) => handleFieldChange(index, 'name', e.target.value)}
                                    className="w-full bg-transparent border border-border/20 rounded px-2 py-1 text-left focus:border-emerald-500 focus:outline-none"
                                />
                            ) : (
                                <TooltipProvider>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <span
                                                className={cn(
                                                    "cursor-pointer hover:text-emerald-500 transition-colors truncate block",
                                                    !m.isActive && "line-through decoration-red-500/50"
                                                )}
                                                title={displayMember.name}
                                                onClick={() => { navigator.clipboard.writeText(displayMember.name); toast.success("Copied name"); }}
                                            >
                                                {displayMember.name}
                                            </span>
                                        </TooltipTrigger>
                                        {!m.isActive && (
                                            <TooltipContent className="bg-popover border border-border p-3 shadow-xl max-w-xs">
                                                <div className="space-y-1.5">
                                                    <div className="flex items-center gap-2 text-red-500">
                                                        <Trash2 className="h-3 w-3" />
                                                        <span className="text-[14px] font-bold uppercase tracking-widest">Compliance Deactivation</span>
                                                    </div>
                                                    <div className="text-[14px] text-muted-foreground">
                                                        {m.deactivatedAt && new Date(m.deactivatedAt).toLocaleDateString()} at {m.deactivatedAt && new Date(m.deactivatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </div>
                                                    {m.deactivationNotes && (
                                                        <div className="bg-muted/50 p-2 rounded text-[14px] italic text-foreground">
                                                            "{m.deactivationNotes}"
                                                        </div>
                                                    )}
                                                </div>
                                            </TooltipContent>
                                        )}
                                    </Tooltip>
                                </TooltipProvider>
                            )}
                        </div>

                        {/* Title */}
                        <div className="w-[50px] text-left shrink-0">
                            {isEditing ? (
                                <input
                                    type="text"
                                    value={displayMember.role}
                                    onChange={(e) => handleFieldChange(index, 'role', e.target.value)}
                                    className="w-full bg-transparent border border-border/20 rounded px-2 py-1 text-left focus:border-emerald-500 focus:outline-none"
                                />
                            ) : (
                                <TooltipProvider>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <span className={cn("text-[14px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md border whitespace-nowrap cursor-default", displayMember.isAdvisor ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" : "bg-blue-500/10 text-blue-500 border-blue-500/20")}>
                                                {(displayMember.role || "").split(' ').map((w: string) => w.charAt(0)).join('')}
                                            </span>
                                        </TooltipTrigger>
                                        <TooltipContent className="bg-popover border border-border text-popover-foreground">
                                            <p className="font-semibold">{displayMember.role}</p>
                                        </TooltipContent>
                                    </Tooltip>
                                </TooltipProvider>
                            )}
                        </div>

                        {/* Login ID */}
                        <div className="w-[100px] text-left shrink-0 font-bold">
                            {isEditing ? (
                                <input
                                    type="text"
                                    value={displayMember.loginId || generateLoginId(displayMember.name, custodianView)}
                                    onChange={(e) => handleFieldChange(index, 'loginId', e.target.value)}
                                    className="w-full bg-transparent border border-border/20 rounded px-2 py-1 text-left focus:border-emerald-500 focus:outline-none"
                                />
                            ) : (
                                <div title={generateLoginId(displayMember.name, custodianView)}>
                                    {generateLoginId(displayMember.name, custodianView)}
                                </div>
                            )}
                        </div>

                        {/* PIN */}
                        <div className="w-[60px] text-left shrink-0 font-bold">
                            {isEditing ? (
                                <input
                                    type="text"
                                    value={displayMember.pin}
                                    onChange={(e) => handleFieldChange(index, 'pin', e.target.value)}
                                    className="w-full bg-transparent border border-border/20 rounded px-2 py-1 text-left focus:border-emerald-500 focus:outline-none"
                                    disabled={!["Pershing", "PAS"].includes(custodianView)}
                                />
                            ) : (
                                <div title={["Pershing", "PAS"].includes(custodianView) ? displayMember.pin : "N/A"}>
                                    {["Pershing", "PAS"].includes(custodianView) ? displayMember.pin : "N/A"}
                                </div>
                            )}
                        </div>

                        {/* Email */}
                        <div className="flex-[2] text-left text-muted-foreground font-bold">
                            {isEditing ? (
                                <input
                                    type="email"
                                    value={displayMember.email}
                                    onChange={(e) => handleFieldChange(index, 'email', e.target.value)}
                                    className="w-full bg-transparent border border-border/20 rounded px-2 py-1 text-left focus:border-emerald-500 focus:outline-none"
                                />
                            ) : (
                                <div className="truncate" title={displayMember.email}>
                                    {displayMember.email}
                                </div>
                            )}
                        </div>

                        {/* Phone */}
                        <div className="w-[125px] text-left shrink-0 text-muted-foreground font-bold">
                            {isEditing ? (
                                <input
                                    type="tel"
                                    value={displayMember.phone || ''}
                                    onChange={(e) => handleFieldChange(index, 'phone', e.target.value)}
                                    className="w-full bg-transparent border border-border/20 rounded px-2 py-1 text-left focus:border-emerald-500 focus:outline-none"
                                />
                            ) : (
                                <div title={displayMember.phone || "-"}>
                                    {displayMember.phone || "-"}
                                </div>
                            )}
                        </div>

                        {/* CRD */}
                        <div className="w-[80px] text-left shrink-0 font-bold">
                            {isEditing ? (
                                <input
                                    type="text"
                                    value={displayMember.crd}
                                    onChange={(e) => handleFieldChange(index, 'crd', e.target.value)}
                                    className="w-full bg-transparent border border-border/20 rounded px-2 py-1 text-left focus:border-emerald-500 focus:outline-none"
                                />
                            ) : (
                                <div title={displayMember.crd}>
                                    {displayMember.crd}
                                </div>
                            )}
                        </div>

                        {/* Tech Stack */}
                        <div className="w-[120px] text-left shrink-0 font-bold">
                            {displayMember.isAdvisor ? (() => {
                                const stacks = (displayMember.tech_stack !== undefined && displayMember.tech_stack !== null)
                                    ? displayMember.tech_stack
                                    : getTechStack(displayMember.name);

                                if (isEditing) {
                                    return (
                                        <Popover>
                                            <PopoverTrigger asChild>
                                                <button
                                                    className="h-8 w-full text-[13px] font-normal justify-start flex items-center bg-transparent border border-border/20 rounded px-2 text-left focus:border-emerald-500 focus:outline-none"
                                                >
                                                    <span className="flex-1 truncate">
                                                        {stacks && stacks.length > 0 ? `${stacks.length} Selected` : "Select Stack"}
                                                    </span>
                                                    <ChevronDown className="ml-2 h-3 w-3 opacity-50 shrink-0" />
                                                </button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-[200px] p-0 border border-border/20 shadow-lg" align="start">
                                                <div className="p-2 space-y-2">
                                                    {["Adhesion", "Orion Eclipse", "Moment"].map((option) => (
                                                        <div key={option} className="flex items-center space-x-2 p-1 hover:bg-muted/50 rounded cursor-pointer"
                                                            onClick={() => {
                                                                const current = stacks || [];
                                                                const exists = current.includes(option);
                                                                const newValue = exists
                                                                    ? current.filter((s: string) => s !== option)
                                                                    : [...current, option];
                                                                handleTechStackChange(index, newValue);
                                                            }}
                                                        >
                                                            <Checkbox
                                                                id={`stack-new-${index}-${option}`}
                                                                checked={stacks?.includes(option)}
                                                                className="pointer-events-none data-[state=checked]:bg-emerald-500 data-[state=checked]:border-emerald-500"
                                                            />
                                                            <label
                                                                htmlFor={`stack-new-${index}-${option}`}
                                                                className="text-sm cursor-pointer flex-1 pointer-events-none"
                                                            >
                                                                {option}
                                                            </label>
                                                        </div>
                                                    ))}
                                                </div>
                                            </PopoverContent>
                                        </Popover>
                                    );
                                }

                                if (!stacks || stacks.length === 0) return <span className="text-muted-foreground">NONE</span>;

                                if (stacks.length === 1) {
                                    return <span className="text-muted-foreground">{stacks[0]}</span>;
                                }

                                return (
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <button className="text-[15px] text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1">
                                                See All <span className="opacity-50">({stacks.length})</span>
                                            </button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-2 border-border/10 bg-card shadow-xl" align="start">
                                            <div className="flex flex-col gap-1">
                                                {stacks.map((s: string) => (
                                                    <div key={s} className="text-[15px] font-medium px-2 py-1.5 hover:bg-muted rounded-md transition-colors">
                                                        {s}
                                                    </div>
                                                ))}
                                            </div>
                                        </PopoverContent>
                                    </Popover>
                                );
                            })() : null}
                        </div>

                        {/* Calls */}
                        <div className="w-[60px] text-left shrink-0 font-bold">{displayMember.calls}</div>

                        {/* Tickets */}
                        <div className="w-[100px] text-left shrink-0 font-bold">{displayMember.tickets}</div>

                        {/* Actions */}
                        <div className="w-[50px] shrink-0 flex justify-end">
                            {isEditing ? (
                                <div className="flex items-center justify-center gap-2">
                                    <button
                                        onClick={() => handleSaveRow(index)}
                                        className="p-1 text-emerald-500 hover:bg-emerald-500/10 rounded transition-colors"
                                        title="Save"
                                    >
                                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                                    </button>
                                    <button
                                        onClick={() => setEditingRowIndex(null)}
                                        className="p-1 text-red-400 hover:bg-red-500/10 rounded transition-colors"
                                        title="Cancel"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                </div>
                            ) : (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0 rounded-full hover:bg-accent text-muted-foreground hover:text-foreground">
                                            <MoreVertical className="h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-[180px]">
                                        <DropdownMenuItem onClick={() => handleEditRow(index)} className="cursor-pointer">
                                            <Edit className="h-3.5 w-3.5 text-blue-500" />
                                            <span className="text-[14px] font-medium text-blue-500">Edit</span>
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleToggleActive(m)} className="cursor-pointer">
                                            {m.isActive ? (
                                                <>
                                                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                                                    <span className="text-[14px] font-medium text-red-500">Deactivate</span>
                                                </>
                                            ) : (
                                                <>
                                                    <RotateCcw className="h-3.5 w-3.5 text-emerald-500" />
                                                    <span className="text-[14px] font-medium text-emerald-500">Reactivate</span>
                                                </>
                                            )}
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            )}
                        </div>
                    </div>
                </div>
            );
        })}
    </div>
</Card>
