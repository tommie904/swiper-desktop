const CliEntry = ({ children, className, prefix = 'system' }) => {
    return (
        <div aria-label="cli-entry-log" className={`${className} transition-all fade-in-translate-full tracking-wider flex flex-row gap-2`}>
            <p className="flex flex-row gap-2 font-bold text-nowrap">
                <>[</>
                {prefix}
                <>]</>
            </p>
            <p className=" opacity-85">{children}</p>
        </div>
    )
}

export default CliEntry;