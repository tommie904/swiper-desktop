const CliEntry = ({ children, className, prefix = 'system' }) => {
    return (
        <div aria-label="cli-entry-log" className={`${className} flex flex-row gap-2`}>
            <p className="flex flex-row gap-2 font-bold">
                <>[</>
                {prefix}
                <>]</>
            </p>
            <p className=" opacity-85">{children}</p>
            
        </div>
    )
}

export default CliEntry;